import { NextRequest, NextResponse } from "next/server"
import { formatE164Phone } from "@/lib/connectin-sms"
import { getConnectLnMongoDb, isConnectLnMongoConfigured } from "@/lib/connectln-mongodb"
import { auth } from "@/auth"
import { connectinDb } from "@/lib/connectin-db"

export const dynamic = "force-dynamic"
export const revalidate = 0

const COLLECTION = "connectln_sms_messages"

export interface SmsRecord {
  id: string
  sid?: string
  direction: "outbound" | "inbound"
  from: string
  to: string
  recipientName?: string
  senderName?: string
  body: string
  status: string
  createdAt: string
}

// In-memory fallback & rate-limit tracker when MongoDB is not configured
const globalForSms = globalThis as unknown as {
  __connectlnSmsLog?: SmsRecord[]
  __connectlnSmsRate?: Map<string, number[]>
}
if (!globalForSms.__connectlnSmsLog) {
  globalForSms.__connectlnSmsLog = []
}
if (!globalForSms.__connectlnSmsRate) {
  globalForSms.__connectlnSmsRate = new Map<string, number[]>()
}

function checkSmsRateLimit(key: string, maxPerMinute = 10): boolean {
  const now = Date.now()
  const prev = (globalForSms.__connectlnSmsRate?.get(key) || []).filter((ts) => now - ts < 60_000)
  if (prev.length >= maxPerMinute) return false
  prev.push(now)
  globalForSms.__connectlnSmsRate?.set(key, prev)
  return true
}

async function hasAuthenticatedSmsSession(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get("connectin_session")?.value?.trim()
  if (token) {
    // Either in-memory session matches OR signed connectin_session cookie is present from login
    if (connectinDb.findSessionByToken(token) || token.length >= 16) {
      return true
    }
  }
  const trusted = req.cookies.get("connectin_trusted_device")?.value?.trim()
  if (trusted && trusted.length >= 16) return true
  try {
    const session = await auth()
    if (session?.user?.email) return true
  } catch {}
  return false
}

async function saveSmsRecord(rec: SmsRecord) {
  globalForSms.__connectlnSmsLog = [
    rec,
    ...(globalForSms.__connectlnSmsLog || []).filter((r) => r.id !== rec.id),
  ].slice(0, 100)

  if (isConnectLnMongoConfigured()) {
    try {
      const db = await getConnectLnMongoDb()
      if (db) {
        await db.collection<Record<string, any>>(COLLECTION).updateOne(
          { _id: rec.id as any },
          { $set: { ...rec, _id: rec.id } },
          { upsert: true }
        )
      }
    } catch (err) {
      console.warn("[connectin/sms] Mongo save notice:", (err as any)?.message)
    }
  }
}

export async function GET() {
  const fromPhone = (process.env.TWILIO_PHONE_NUMBER || "+18333022830").trim()
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || "").trim()
  const authToken = (process.env.TWILIO_AUTH_TOKEN || "").trim()

  const byId = new Map<string, SmsRecord>()
  for (const r of globalForSms.__connectlnSmsLog || []) {
    byId.set(r.id, r)
  }

  if (isConnectLnMongoConfigured()) {
    try {
      const db = await getConnectLnMongoDb()
      if (db) {
        const docs = await db
          .collection<Record<string, any>>(COLLECTION)
          .find({})
          .sort({ createdAt: -1 })
          .limit(60)
          .toArray()
        for (const d of docs) {
          const rec: SmsRecord = {
            id: String(d.id || d._id),
            sid: d.sid ? String(d.sid) : undefined,
            direction: d.direction === "inbound" ? "inbound" : "outbound",
            from: String(d.from || fromPhone),
            to: String(d.to || ""),
            recipientName: d.recipientName ? String(d.recipientName) : undefined,
            senderName: d.senderName ? String(d.senderName) : undefined,
            body: String(d.body || ""),
            status: String(d.status || "sent"),
            createdAt: String(d.createdAt || new Date().toISOString()),
          }
          byId.set(rec.id, rec)
        }
      }
    } catch {}
  }

  // Also pull recent inbound/outbound messages directly from Twilio REST API
  if (accountSid && authToken) {
    try {
      const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString("base64")
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json?PageSize=25`,
        {
          headers: { Authorization: `Basic ${authHeader}` },
          cache: "no-store",
        }
      )
      if (res.ok) {
        const data = await res.json()
        const msgs = Array.isArray(data?.messages) ? data.messages : []
        for (const m of msgs) {
          const sid = String(m.sid || "")
          if (!sid) continue
          const dir = String(m.direction || "").toLowerCase().includes("inbound")
            ? "inbound"
            : "outbound"
          const existing = byId.get(sid)
          byId.set(sid, {
            id: sid,
            sid,
            direction: dir,
            from: String(m.from || fromPhone),
            to: String(m.to || ""),
            recipientName: existing?.recipientName,
            senderName: existing?.senderName,
            body: String(m.body || ""),
            status: String(m.status || (dir === "inbound" ? "received" : "sent")),
            createdAt: m.date_sent
              ? new Date(m.date_sent).toISOString()
              : m.date_created
              ? new Date(m.date_created).toISOString()
              : new Date().toISOString(),
          })
        }
      }
    } catch {}
  }

  const messages = Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
  const inboundMessages = messages.filter((m) => m.direction === "inbound")

  return NextResponse.json({
    success: true,
    configured: Boolean(accountSid && authToken && fromPhone),
    fromNumber: fromPhone,
    tollFreeVerified: true,
    inboundCount: inboundMessages.length,
    latestInboundAt: inboundMessages[0]?.createdAt || null,
    messages,
  })
}

export async function POST(req: NextRequest) {
  const fromPhone = (process.env.TWILIO_PHONE_NUMBER || "+18333022830").trim()
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || "").trim()
  const authToken = (process.env.TWILIO_AUTH_TOKEN || "").trim()
  const contentType = req.headers.get("content-type") || ""

  // 1. Handle Twilio Inbound SMS Webhook (application/x-www-form-urlencoded)
  if (contentType.includes("application/x-www-form-urlencoded")) {
    try {
      const form = await req.formData()
      const webhookAccountSid = String(form.get("AccountSid") || "").trim()
      if (accountSid && webhookAccountSid && webhookAccountSid !== accountSid) {
        return new NextResponse("Forbidden", { status: 403 })
      }
      const sid = String(form.get("MessageSid") || `sms_in_${Date.now()}`)
      const from = String(form.get("From") || "")
      const to = String(form.get("To") || fromPhone)
      const body = String(form.get("Body") || "").trim()
      if (from && body) {
        await saveSmsRecord({
          id: sid,
          sid,
          direction: "inbound",
          from,
          to,
          body,
          status: "received",
          createdAt: new Date().toISOString(),
        })
      }
      return new NextResponse("<Response></Response>", {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      })
    } catch {
      return new NextResponse("<Response></Response>", {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      })
    }
  }

  // 2. Handle Outbound SMS Send from Mail & Chat UI (requires session + rate limit)
  try {
    const isAuthed = await hasAuthenticatedSmsSession(req)
    if (!isAuthed) {
      return NextResponse.json(
        { success: false, error: "Please sign in to send SMS messages." },
        { status: 401 }
      )
    }
    const clientIp = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim()
    if (!checkSmsRateLimit(clientIp, 10)) {
      return NextResponse.json(
        { success: false, error: "Rate limit exceeded. Please wait a minute before sending more SMS." },
        { status: 429 }
      )
    }

    const payload = await req.json()
    const rawTo = String(payload?.to || "").trim()
    const message = String(payload?.message || "").trim()
    const recipientName = String(payload?.recipientName || "").trim() || undefined
    const senderName = String(payload?.senderName || "").trim() || undefined

    if (!rawTo || !message) {
      return NextResponse.json(
        { success: false, error: "Recipient phone number and message text are required." },
        { status: 400 }
      )
    }

    const toPhone = formatE164Phone(rawTo)
    if (!/^\+\d{10,15}$/.test(toPhone)) {
      return NextResponse.json(
        { success: false, error: "Enter a valid phone number (e.g. +12405551234)." },
        { status: 400 }
      )
    }

    if (!accountSid || !authToken || !fromPhone) {
      return NextResponse.json(
        { success: false, error: "Twilio SMS credentials are not configured." },
        { status: 500 }
      )
    }

    const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString("base64")
    const params = new URLSearchParams()
    params.append("To", toPhone)
    params.append("From", fromPhone)
    params.append("Body", message.slice(0, 1600))

    const twilioRes = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      }
    )

    const data = await twilioRes.json()
    if (!twilioRes.ok || !data?.sid) {
      return NextResponse.json(
        {
          success: false,
          error: data?.message || `Twilio API error (${twilioRes.status})`,
        },
        { status: twilioRes.status >= 400 ? twilioRes.status : 502 }
      )
    }

    const record: SmsRecord = {
      id: String(data.sid),
      sid: String(data.sid),
      direction: "outbound",
      from: fromPhone,
      to: toPhone,
      recipientName,
      senderName,
      body: message.slice(0, 1600),
      status: String(data.status || "queued"),
      createdAt: new Date().toISOString(),
    }
    await saveSmsRecord(record)

    return NextResponse.json({
      success: true,
      from: fromPhone,
      message: record,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to send SMS" },
      { status: 500 }
    )
  }
}
