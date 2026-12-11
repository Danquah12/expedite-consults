import React from "react"
import { LegalPageShell } from "@/components/legal/LegalPageShell"

export const metadata = {
  title: "Refund & Billing Policy | ConnectLn",
  description:
    "Clear subscription cancellation, refund eligibility, job listing, and Stripe billing support terms for ConnectLn.",
}

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      activeHref="/legal/refund-policy"
      badge="Billing & Refunds"
      title="Refund, Cancellation & Billing Policy"
      subtitle="Clear, customer-friendly billing terms for ConnectLn Pro, Noctis Frontiers Specialist, Business Plans, Promoted Jobs, and Marketplace purchases."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">1. Subscription Cancellations</h2>
        <p>
          You may cancel any monthly or annual subscription (ConnectLn Pro, Noctis Frontiers Specialist, Verified Business, or Enclave Sponsorship) at any time prior to your renewal date. Upon cancellation, your paid features remain active through the end of your current paid billing period, and you will not be charged again.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">2. 7-Day Satisfaction Refund Window (Subscriptions)</h2>
        <p>
          First-time subscribers to ConnectLn Pro, Noctis Frontiers Specialist, or Verified Business may request a <strong>full refund within 7 calendar days</strong> of initial purchase if the platform does not meet your expectations. Renewal charges are non-refundable once processed unless billed in error, in which case we promptly issue a full refund.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">3. Promoted Job Listings &amp; Video Sponsorships</h2>
        <p>
          Promoted Job Listings (\$149 / 30 days) and Sponsored Enclave Video placements may be canceled for a full refund prior to campaign activation or within 24 hours if the listing has not yet received impressions. Once active and delivering impressions across ConnectLn enclaves, charges are prorated only in the event of a platform outage or billing error.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">4. Marketplace &amp; Milestone Engagements</h2>
        <p>
          Milestone-based enterprise services purchased through ConnectLn Marketplace are governed by the Statement of Work (SOW) and milestone schedule displayed at checkout (for example, 35% kickoff / 30% midpoint / 35% final report release). Undelivered future milestones are never billed if an engagement is mutually paused or canceled before work commences on that milestone.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">5. How to Request a Refund or Billing Help</h2>
        <p>
          Please email{" "}
          <a href="mailto:asiedudanquah@gmail.com" className="font-semibold text-[#0A66C2] hover:underline">
            asiedudanquah@gmail.com
          </a>{" "}
          with your account email, receipt/invoice number, and reason for request. Approved Stripe refunds are initiated within <strong>2 business days</strong> and typically appear on your original payment method within 5–10 business days depending on your bank.
        </p>
      </section>
    </LegalPageShell>
  )
}
