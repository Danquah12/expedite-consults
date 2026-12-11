import React from "react"
import Link from "next/link"
import { LegalPageShell } from "@/components/legal/LegalPageShell"

export const metadata = {
  title: "Terms of Service | ConnectLn",
  description:
    "Commercial Terms of Service governing ConnectLn accounts, paid subscriptions, job postings, marketplace sales, and Noctis Frontiers.",
}

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      activeHref="/legal/terms"
      badge="Terms of Service"
      title="ConnectLn Terms of Service"
      subtitle="Agreement governing your use of ConnectLn, Mail & Chat, Calls, Media, Bazaar/Marketplace, Jobs, and Noctis Frontiers."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">1. Acceptance of Terms</h2>
        <p>
          By accessing or using ConnectLn (<strong>https://conectln.com</strong>) or any related services operated by{" "}
          <strong>Expedite Consults, LLC</strong>, you agree to be bound by these Terms of Service, our{" "}
          <Link href="/legal/privacy-policy" className="font-semibold text-[#0A66C2] hover:underline">Privacy Policy</Link>,{" "}
          <Link href="/legal/refund-policy" className="font-semibold text-[#0A66C2] hover:underline">Refund &amp; Billing Policy</Link>, and{" "}
          <Link href="/legal/disclaimers" className="font-semibold text-[#0A66C2] hover:underline">Noctis Disclaimers</Link>. You must be at least 18 years old (or the age of majority in your jurisdiction) to create a commercial account.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">2. Account Integrity &amp; Phone Verification</h2>
        <p>
          You agree to provide accurate identity and profession details, maintain the security of your login credentials, and never impersonate another licensed professional, physician, engineer, employer, or government official. We may suspend or terminate accounts engaged in fraud, spam, harassment, scraping, or unauthorized credential misrepresentation.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">3. Paid Subscriptions, Jobs &amp; Marketplace Fees</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Subscriptions (ConnectLn Pro, Noctis Frontiers Specialist, Verified Business, Enclave Sponsorships):</strong> Billed in advance on a recurring monthly or annual cycle via <strong>Stripe</strong>. Subscriptions renew automatically unless canceled before the next billing date.</li>
          <li><strong>One-Time Purchases (Promoted Job Posts &amp; Marketplace Milestones):</strong> Charged at checkout according to the price displayed prior to confirmation.</li>
          <li><strong>Taxes:</strong> Applicable US sales tax, VAT, or GST may be added at checkout based on your billing jurisdiction.</li>
          <li><strong>Cancellations &amp; Refunds:</strong> Governed by our{" "}
            <Link href="/legal/refund-policy" className="font-semibold text-[#0A66C2] hover:underline">Refund &amp; Billing Policy</Link>.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">4. User Content &amp; Intellectual Property</h2>
        <p>
          You retain ownership of the posts, videos, job listings, and products you upload to ConnectLn. By publishing content on the platform, you grant Expedite Consults, LLC a non-exclusive, worldwide, royalty-free license to host, stream, transcode, translate, and display that content solely to operate and promote the ConnectLn service. You warrant that you own or hold all necessary rights to any media you upload. Copyright complaints are handled under our{" "}
          <Link href="/legal/dmca" className="font-semibold text-[#0A66C2] hover:underline">DMCA Policy</Link>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">5. Prohibited Conduct</h2>
        <p>
          You may not use ConnectLn to transmit unlawful, infringing, deceptive, or malicious content; attempt to bypass access controls, rate limits, or payment gates; harass users via ConnectLn Calls or Mail &amp; Chat; or deploy automated bots to inflate engagement or scrape member data.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">6. Disclaimers &amp; Limitation of Liability</h2>
        <p>
          ConnectLn and Noctis Frontiers are provided &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE.&rdquo; To the fullest extent permitted by law, Expedite Consults, LLC disclaims implied warranties of merchantability, fitness for a particular purpose, and non-infringement, and our aggregate liability for any claim arising out of the service shall not exceed the total fees you paid to Expedite Consults, LLC in the twelve (12) months preceding the claim (or \$100 USD if you are on a free plan).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">7. Governing Law</h2>
        <p>
          These Terms are governed by the laws of the United States and the State of Maryland, without regard to conflict-of-law principles. Any disputes shall be resolved first through good-faith written notice to{" "}
          <a href="mailto:asiedudanquah@gmail.com" className="font-semibold text-[#0A66C2] hover:underline">asiedudanquah@gmail.com</a>.
        </p>
      </section>
    </LegalPageShell>
  )
}
