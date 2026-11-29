import { Resend } from "resend";

const DEFAULT_FROM_EMAIL = "auth@expediteconsults.com";
const HUB_ENDPOINT = "https://bazaar-standalone.vercel.app/api/order-email";

export async function sendOwnerRevenueAlert(params: {
  eventLabel: string;
  hubEventType?: "subscription_started" | "checkout_submit" | "payment_completed";
  itemTitle: string;
  amountUsd?: number;
  customerName?: string;
  customerEmail?: string;
  referenceId?: string;
  pagePath?: string;
}) {
  const ownerEmail = (process.env.OWNER_ALERT_EMAIL || "kasiedu@expediteconsults.com").trim();
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const amt = Number(params.amountUsd || 0);
  const amtText = amt > 0 ? `$${amt.toFixed(2)}` : "";

  if (apiKey) {
    try {
      const resend = new Resend(apiKey);
      const fromAddr = (process.env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL).trim();
      const safeFrom = fromAddr.includes("<") ? fromAddr : `Expedite Consults Alerts <${fromAddr}>`;
      const esc = (s: string) =>
        String(s || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");

      await resend.emails.send({
        from: safeFrom,
        to: [ownerEmail],
        replyTo: params.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(params.customerEmail) ? params.customerEmail : DEFAULT_FROM_EMAIL,
        subject: `💰 [Expedite Consults] ${params.eventLabel}${amtText ? ` (${amtText})` : ""} — ${params.itemTitle}`,
        text: [
          `Expedite Consults Alert: ${params.eventLabel}`,
          `Item: ${params.itemTitle}`,
          amtText ? `Amount: ${amtText}` : "",
          params.customerEmail ? `Customer: ${params.customerName || "Client"} (${params.customerEmail})` : "",
          params.referenceId ? `Reference: ${params.referenceId}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
        html: `<div style="font-family:Inter,system-ui,sans-serif;max-width:560px;margin:0 auto;padding:20px;background:#faf8f5;color:#1c1917"><div style="background:#fff;border:1px solid #e7e1d8;border-radius:14px;padding:22px"><div style="font-size:11px;font-weight:700;color:#3f6b54;text-transform:uppercase">EXPEDITE CONSULTS · OWNER ALERT</div><h2 style="margin:8px 0 10px">${esc(params.eventLabel)}${amtText ? ` (${amtText})` : ""}</h2><p style="margin:0 0 8px;font-size:14px"><strong>${esc(params.itemTitle)}</strong></p>${params.customerEmail ? `<p style="margin:0;font-size:13px;color:#57534e">${esc(params.customerName || "Client")} (${esc(params.customerEmail)})</p>` : ""}</div></div>`,
      });
    } catch (err) {
      console.warn("[Expedite owner alert warn]", err);
    }
  }

  fetch(HUB_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "track_event",
      platform: "expedite-consults",
      eventType: params.hubEventType || "checkout_submit",
      productName: params.itemTitle,
      price: amt,
      buyerEmail: params.customerEmail || "",
      source: "Direct",
      pagePath: params.pagePath || "/",
    }),
  }).catch(() => {});
}
