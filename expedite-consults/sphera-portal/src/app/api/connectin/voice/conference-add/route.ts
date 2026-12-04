import { NextRequest, NextResponse } from "next/server"
import {
  lookupWhatsAppRecipient,
  refreshWhatsAppDirectoryCache,
  sendIncomingCallWebPush,
} from "@/lib/connectin-whatsapp-directory"
import {
  normalizeDialablePhone,
  looksLikePhoneNumber,
  formatPrettyPhoneDisplay,
} from "@/lib/connectin-twilio-voice"

export const dynamic = "force-dynamic"
export const revalidate = 0

export function makeConferenceRoomName(callId: string): string {
  const clean = String(callId || "room").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 52)
  return clean.startsWith("conf_") ? clean : `conf_${clean}`
}

function makeInviteeKey(params: { phone?: string; email?: string; name?: string }): string {
  const digits = String(params.phone || "").replace(/[^\d]/g, "")
  if (digits.length >= 7) return `tel_${digits}`
  const em = String(params.email || "").trim().toLowerCase()
  if (em) return `em_${em.replace(/[^a-z0-9@._-]/g, "_")}`
  const nm = String(params.name || "guest")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .slice(0, 48)
  return `nm_${nm}`
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms)
    promise
      .then((val) => {
        clearTimeout(timer)
        resolve(val)
      })
      .catch(() => {
        clearTimeout(timer)
        resolve(fallback)
      })
  })
}

interface RawInviteeInput {
  targetPhone?: string
  targetName?: string
  targetEmail?: string
  targetAvatar?: string
}

async function resolveInviteeEntry(
  inv: RawInviteeInput,
  ctx: {
    callId: string
    callMode: "audio" | "video"
    callerName: string
    callerPhone: string
    callerEmail: string
    origin: string
    skipForcedRefresh: boolean
  }
) {
  const explicitName =
    inv?.targetName && !looksLikePhoneNumber(inv.targetName) ? String(inv.targetName).trim() : ""
  const explicitPhone =
    inv?.targetPhone && looksLikePhoneNumber(inv.targetPhone)
      ? normalizeDialablePhone(String(inv.targetPhone))
      : ""
  const explicitEmail = String(inv?.targetEmail || "").trim()
  const explicitAvatar = String(inv?.targetAvatar || "").trim()

  const lookup = await lookupWhatsAppRecipient({
    targetPhone: inv?.targetPhone,
    targetName: inv?.targetName,
    targetEmail: inv?.targetEmail,
    skipForcedRefresh: ctx.skipForcedRefresh,
  })

  // Guard against loose lookup colliding with the caller's own profile when caller explicitly picked someone else
  const callerPhoneDigits = ctx.callerPhone.replace(/[^\d]/g, "")
  const lookedUpDigits = (lookup.dialablePhone || "").replace(/[^\d]/g, "")
  const lookupMatchedCallerByMistake =
    Boolean(explicitName) &&
    explicitName.toLowerCase() !== ctx.callerName.toLowerCase() &&
    !explicitPhone &&
    callerPhoneDigits.length >= 7 &&
    lookedUpDigits.length >= 7 &&
    callerPhoneDigits.slice(-10) === lookedUpDigits.slice(-10)

  const effectiveMember = lookupMatchedCallerByMistake ? null : lookup.member
  const effectiveRegistered = lookupMatchedCallerByMistake ? false : lookup.isRegisteredOnConnectLn
  const recipientPhone = lookupMatchedCallerByMistake
    ? explicitPhone
    : explicitPhone || lookup.dialablePhone || ""

  // Preserve caller's explicitly chosen display name so a group member never silently changes identity
  const recipientName =
    explicitName ||
    effectiveMember?.name ||
    (recipientPhone ? formatPrettyPhoneDisplay(recipientPhone) : "Invited Participant")

  const recipientEmail =
    explicitEmail ||
    effectiveMember?.email ||
    (recipientName.toLowerCase() === ctx.callerName.toLowerCase() ? ctx.callerEmail : "")

  const memberNameMatches =
    Boolean(effectiveMember?.name) &&
    (!explicitName ||
      effectiveMember!.name.trim().toLowerCase() === explicitName.toLowerCase())

  const recipientAvatar =
    explicitAvatar || (memberNameMatches ? effectiveMember?.avatar || "" : "")

  const joinUrl = `${ctx.origin}/connectin?waCall=${encodeURIComponent(
    ctx.callId
  )}&mode=${ctx.callMode}&callerName=${encodeURIComponent(
    ctx.callerName
  )}&callerPhone=${encodeURIComponent(
    ctx.callerPhone
  )}&invitedName=${encodeURIComponent(recipientName)}&autoAnswer=1`

  const inviteeId = makeInviteeKey({
    phone: recipientPhone,
    email: recipientEmail,
    name: recipientName,
  })

  const digits = recipientPhone.replace(/[^\d]/g, "")
  const shareText = `${
    ctx.callMode === "video" ? "📹" : "📞"
  } ${ctx.callerName} is calling you on ConnectLn (Free Internet ${
    ctx.callMode === "video" ? "Video" : "Voice"
  } Call)! Tap to join live: ${joinUrl}`

  return {
    inviteeId,
    recipientName,
    recipientPhone,
    recipientEmail,
    recipientAvatar,
    joinUrl,
    effectiveMember,
    effectiveRegistered,
    whatsappShareUrl: digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(shareText)}`
      : `https://wa.me/?text=${encodeURIComponent(shareText)}`,
    nativeSmsHref: recipientPhone
      ? `sms:${recipientPhone}?&body=${encodeURIComponent(shareText)}`
      : `sms:?&body=${encodeURIComponent(shareText)}`,
    nativeTelHref: recipientPhone ? `tel:${recipientPhone}` : "",
  }
}

/**
 * 100% Pure Internet Group & 1-on-1 Call Signaling + User-Borne SIM/SMS Handoff.
 * Zero Twilio Voice PSTN legs (`$0.00` server carrier charges) and zero Twilio server SMS.
 * Rings registered ConnectLn members via Web Push + shared WebRTC room + free Email push,
 * and returns `sms:`, `tel:`, and `wa.me` URIs so the caller's own phone plan handles any offline SIM/SMS handoff.
 *
 * Supports atomic `action: "add_batch"` so multi-participant group calls (6, 10, 20+ members)
 * refresh the directory once, write all invitees atomically in one roster upsert (zero race conditions),
 * and ring everyone in parallel without serverless timeouts.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const action = String(body?.action || "add")

    // Legacy status / hangup actions return cleanly with zero Twilio Voice calls
    if (action === "status") {
      return NextResponse.json({ ok: true, internetOnly: true, statuses: {} })
    }
    if (action === "hangup_participant" || action === "end_all") {
      return NextResponse.json({ ok: true, internetOnly: true, endedCount: 0 })
    }

    const callId = String(body?.callId || `wa_${Date.now().toString(36)}`).trim()
    const conferenceName = makeConferenceRoomName(body?.conferenceName || callId)
    const callMode: "audio" | "video" = body?.callMode === "audio" ? "audio" : "video"
    const callerName = String(body?.callerName || "ConnectLn Caller").trim()
    const callerPhone = body?.callerPhone ? normalizeDialablePhone(String(body.callerPhone)) : ""
    const callerEmail = String(body?.callerEmail || "").trim()
    const callerAvatar = String(body?.callerAvatar || "").trim()
    const hostUserId = String(body?.hostUserId || callerEmail || callerName || "host").trim()

    const origin =
      req.nextUrl.origin && !req.nextUrl.origin.includes("localhost")
        ? req.nextUrl.origin
        : "https://conectln.com"

    // ATOMIC BATCH GROUP ADD (for 2..200 pre-selected or multi-checked group call invitees)
    if (action === "add_batch" && Array.isArray(body?.invitees) && body.invitees.length > 0) {
      const rawInvitees: RawInviteeInput[] = body.invitees.slice(0, 200)
      // Refresh directory cache ONCE up front (with bounded timeout so slow KV never blocks call launch)
      await withTimeout(refreshWhatsAppDirectoryCache(false), 3000, null)

      const resolvedList = await Promise.all(
        rawInvitees.map((inv) =>
          resolveInviteeEntry(inv, {
            callId,
            callMode,
            callerName,
            callerPhone,
            callerEmail,
            origin,
            skipForcedRefresh: true,
          })
        )
      )

      const nowMs = Date.now()
      const isLargeGroup = resolvedList.length > 40
      const rosterPayload = resolvedList.map((r) => ({
        id: r.inviteeId,
        name: r.recipientName,
        phone: r.recipientPhone || undefined,
        email: r.recipientEmail || undefined,
        // Keep large 40..200 member roster docs ultra-compact by omitting inline data: URIs
        avatar:
          r.recipientAvatar && (!isLargeGroup || !r.recipientAvatar.startsWith("data:"))
            ? r.recipientAvatar.slice(0, 512)
            : undefined,
        status: "invited" as const,
        callSid: "",
        updated_at_ms: nowMs,
      }))

      // 1. Atomic single write of ALL invitees (up to 200) into the shared call store (zero Firebase KV race!)
      const first = resolvedList[0]
      const upsertBatchRes = await withTimeout(
        fetch(`${origin}/api/v1/calls`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "upsert_invitee",
            call_id: callId,
            call_type: callMode,
            skip_push: true,
            user_id: hostUserId,
            display_name: callerName,
            avatar: callerAvatar || undefined,
            initiator_avatar: callerAvatar || undefined,
            initiator_phone: callerPhone || undefined,
            target_recipient_name:
              resolvedList.length > 1
                ? `${first.recipientName} + ${resolvedList.length - 1} others`
                : first.recipientName,
            target_recipient_phone: first.recipientPhone || undefined,
            target_recipient_email: first.recipientEmail || undefined,
            invited_roster_updates: rosterPayload,
          }),
        })
          .then((r) => r.json())
          .catch(() => null),
        4500,
        null
      )

      // If caller already cancelled/ended the call while invitees were resolving, NEVER blast Web Push or email rings!
      if (
        upsertBatchRes?.event_type === "call.ended" ||
        upsertBatchRes?.call?.state === "ENDED"
      ) {
        return NextResponse.json({
          ok: true,
          cancelled: true,
          internetOnly: true,
          batch: true,
          count: 0,
          callId,
          conferenceName,
          callMode,
          results: [],
        })
      }

      // 2. Ring ALL invitees in bounded chunks of 20 within a 3.5s total budget so 200-person launches stay fast
      const ringDeadlineMs = Date.now() + 3500
      const ringOutcomes: any[] = []
      const CHUNK_SIZE = 20
      for (let offset = 0; offset < resolvedList.length; offset += CHUNK_SIZE) {
        const chunk = resolvedList.slice(offset, offset + CHUNK_SIZE)
        const remainingMs = Math.max(250, ringDeadlineMs - Date.now())
        const chunkResults = await Promise.all(
          chunk.map(async (r) => {
            const hasPushSubs = Boolean(
              r.effectiveMember &&
                ((r.effectiveMember.pushSubscriptions?.length || 0) > 0 ||
                  (r.effectiveMember.fcmTokens?.length || 0) > 0)
            )
            const shouldEmailRing = Boolean(r.recipientEmail) && remainingMs > 400
            const [pushRes, ringCellData] = await Promise.all([
              r.effectiveMember && hasPushSubs && remainingMs > 300
                ? withTimeout(
                    sendIncomingCallWebPush({
                      member: r.effectiveMember,
                      callId,
                      callMode,
                      callerName,
                      callerPhone,
                      callerAvatar,
                      joinUrl: r.joinUrl,
                    }),
                    Math.min(2500, remainingMs),
                    { deliveredCount: 0, mobileDeliveredCount: 0, attemptedCount: 0 }
                  )
                : Promise.resolve({ deliveredCount: 0, mobileDeliveredCount: 0, attemptedCount: 0 }),
              shouldEmailRing
                ? withTimeout(
                    fetch(`${origin}/api/connectin/voice/ring-cell`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        toPhone: r.recipientPhone || undefined,
                        targetName: r.recipientName,
                        targetEmail: r.recipientEmail || undefined,
                        callerName,
                        callerEmail: callerEmail || undefined,
                        callMode,
                        joinUrl: r.joinUrl,
                      }),
                    })
                      .then((res) => res.json())
                      .catch(() => null),
                    Math.min(2500, remainingMs),
                    null
                  )
                : Promise.resolve(null),
            ])
            return {
              ok: true,
              isRegisteredOnConnectLn: r.effectiveRegistered,
              pushDeliveredCount: pushRes.deliveredCount,
              mobilePushDeliveredCount: pushRes.mobileDeliveredCount,
              pushAttemptedCount: pushRes.attemptedCount,
              emailAlertSent: Boolean(ringCellData?.emailSent),
              joinUrl: r.joinUrl,
              whatsappShareUrl: r.whatsappShareUrl,
              nativeSmsHref: r.nativeSmsHref,
              nativeTelHref: r.nativeTelHref,
              recipient: {
                id: r.inviteeId,
                name: r.recipientName,
                phone: r.recipientPhone,
                prettyPhone: r.recipientPhone ? formatPrettyPhoneDisplay(r.recipientPhone) : "",
                email: r.recipientEmail,
                avatar: r.recipientAvatar,
              },
            }
          })
        )
        ringOutcomes.push(...chunkResults)
      }

      return NextResponse.json({
        ok: true,
        internetOnly: true,
        batch: true,
        count: ringOutcomes.length,
        callId,
        conferenceName,
        callMode,
        joinUrl: `${origin}/connectin?waCall=${encodeURIComponent(
          callId
        )}&mode=${callMode}&callerName=${encodeURIComponent(
          callerName
        )}&callerPhone=${encodeURIComponent(callerPhone)}&autoAnswer=1`,
        results: ringOutcomes,
      })
    }

    // SINGLE PARTICIPANT ADD (1-on-1 or individual "+ Add" in-call)
    const resolved = await resolveInviteeEntry(
      {
        targetPhone: body?.targetPhone,
        targetName: body?.targetName,
        targetEmail: body?.targetEmail,
        targetAvatar: body?.targetAvatar,
      },
      {
        callId,
        callMode,
        callerName,
        callerPhone,
        callerEmail,
        origin,
        skipForcedRefresh: false,
      }
    )

    // 1. Sync invitee to the shared call store FIRST so polling sees the room before push/Pusher wakes devices
    const upsertSingleRes = await withTimeout(
      fetch(`${origin}/api/v1/calls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_invitee",
          call_id: callId,
          call_type: callMode,
          skip_push: true,
          user_id: hostUserId,
          display_name: callerName,
          avatar: callerAvatar || undefined,
          initiator_avatar: callerAvatar || undefined,
          initiator_phone: callerPhone || undefined,
          target_recipient_name: resolved.recipientName,
          target_recipient_phone: resolved.recipientPhone || undefined,
          target_recipient_email: resolved.recipientEmail || undefined,
          invited_member: {
            id: resolved.inviteeId,
            name: resolved.recipientName,
            phone: resolved.recipientPhone || undefined,
            email: resolved.recipientEmail || undefined,
            avatar: resolved.recipientAvatar || undefined,
            status: "invited",
            callSid: "",
            updated_at_ms: Date.now(),
          },
        }),
      })
        .then((r) => r.json())
        .catch(() => null),
      4000,
      null
    )

    // Never ring a recipient via Push/Email if the caller already cancelled this call!
    if (
      upsertSingleRes?.event_type === "call.ended" ||
      upsertSingleRes?.call?.state === "ENDED"
    ) {
      return NextResponse.json({
        ok: true,
        cancelled: true,
        internetOnly: true,
        callId,
        conferenceName,
        callMode,
        joinUrl: resolved.joinUrl,
        isRegisteredOnConnectLn: resolved.effectiveRegistered,
        pushDeliveredCount: 0,
        mobilePushDeliveredCount: 0,
        pushAttemptedCount: 0,
        emailAlertSent: false,
        smsAlertSent: false,
        recipient: {
          id: resolved.inviteeId,
          name: resolved.recipientName,
          phone: resolved.recipientPhone,
          prettyPhone: resolved.recipientPhone ? formatPrettyPhoneDisplay(resolved.recipientPhone) : "",
          email: resolved.recipientEmail,
          avatar: resolved.recipientAvatar,
        },
        whatsappShareUrl: resolved.whatsappShareUrl,
        nativeSmsHref: resolved.nativeSmsHref,
        nativeTelHref: resolved.nativeTelHref,
      })
    }

    // 2. Ring recipient's ConnectLn devices via free Web Push & Pusher + Email alert (bounded timeout)
    const [pushRes, ringCellData] = await Promise.all([
      resolved.effectiveMember
        ? withTimeout(
            sendIncomingCallWebPush({
              member: resolved.effectiveMember,
              callId,
              callMode,
              callerName,
              callerPhone,
              callerAvatar,
              joinUrl: resolved.joinUrl,
            }),
            4000,
            { deliveredCount: 0, mobileDeliveredCount: 0, attemptedCount: 0 }
          )
        : Promise.resolve({ deliveredCount: 0, mobileDeliveredCount: 0, attemptedCount: 0 }),
      withTimeout(
        fetch(`${origin}/api/connectin/voice/ring-cell`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            toPhone: resolved.recipientPhone || undefined,
            targetName: resolved.recipientName,
            targetEmail: resolved.recipientEmail || undefined,
            callerName,
            callerEmail: callerEmail || undefined,
            callMode,
            joinUrl: resolved.joinUrl,
          }),
        })
          .then((r) => r.json())
          .catch(() => null),
        4000,
        null
      ),
    ])

    return NextResponse.json({
      ok: true,
      internetOnly: true,
      userBorneCarrierHandoff: true,
      callId,
      conferenceName,
      callMode,
      joinUrl: resolved.joinUrl,
      isRegisteredOnConnectLn: resolved.effectiveRegistered,
      pushDeliveredCount: pushRes.deliveredCount,
      mobilePushDeliveredCount: pushRes.mobileDeliveredCount,
      pushAttemptedCount: pushRes.attemptedCount,
      emailAlertSent: Boolean(ringCellData?.emailSent),
      smsAlertSent: false,
      recipient: {
        id: resolved.inviteeId,
        name: resolved.recipientName,
        phone: resolved.recipientPhone,
        prettyPhone: resolved.recipientPhone ? formatPrettyPhoneDisplay(resolved.recipientPhone) : "",
        email: resolved.recipientEmail,
        avatar: resolved.recipientAvatar,
      },
      whatsappShareUrl: resolved.whatsappShareUrl,
      nativeSmsHref: resolved.nativeSmsHref,
      nativeTelHref: resolved.nativeTelHref,
    })
  } catch (err: any) {
    console.error("[voice/conference-add] error:", err)
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to ring participant over internet" },
      { status: 500 }
    )
  }
}
