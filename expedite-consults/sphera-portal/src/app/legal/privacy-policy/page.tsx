import React from "react"
import Link from "next/link"
import { LegalPageShell } from "@/components/legal/LegalPageShell"

export const metadata = {
  title: "Privacy Policy & SMS Compliance | ConnectLn",
  description:
    "How Expedite Consults, LLC (ConnectLn & Noctis Frontiers) collects, protects, and uses account, SMS/voice verification, AI, and billing data.",
}

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      activeHref="/legal/privacy-policy"
      badge="Privacy & Telecom Compliance"
      title="Privacy Policy & SMS/Voice Consent"
      subtitle="Transparent data stewardship covering ConnectLn accounts, Google & Microsoft SSO, SMS/Voice 2FA verification, Noctis AI tools, and Stripe billing."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">1. Who We Are</h2>
        <p>
          ConnectLn (<strong>https://conectln.com</strong>) and its integrated Noctis Frontiers capabilities are operated by{" "}
          <strong>Expedite Consults, LLC</strong> (&ldquo;ConnectLn,&rdquo; &ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;). This Privacy Policy explains how we collect, use, store, and safeguard personal information when you create an account, verify your phone number, communicate with other professionals, watch or publish media, or purchase subscriptions and marketplace listings.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">2. Information We Collect</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Account &amp; Profile Information:</strong> Full name, email address, verified mobile phone number, profession/enclave selection, headline, avatar, and company details you choose to publish.</li>
          <li><strong>Single Sign-On (Google &amp; Microsoft Entra ID):</strong> Basic profile name, email address, and verified identity claims when you choose to sign in via Google or Microsoft. We never receive or store your Google or Microsoft password.</li>
          <li><strong>Communications &amp; Media:</strong> Messages, calls/voicemails, posts, comments, PDF Studio documents, and uploaded media necessary to deliver ConnectLn Mail &amp; Chat, Calls, and Feed features.</li>
          <li><strong>Payment &amp; Billing Data:</strong> Processed securely by <strong>Stripe</strong>. ConnectLn never stores raw credit card numbers or CVV codes on our servers.</li>
          <li><strong>Security &amp; Session Telemetry:</strong> Unique session identifiers, IP-level abuse protection, and audit logs to prevent impersonation, fraud, and unauthorized access.</li>
        </ul>
      </section>

      <section className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
        <h2 className="text-lg font-bold text-emerald-950">3. SMS, Voice Verification &amp; US A2P 10DLC Policy</h2>
        <p className="text-emerald-950">
          When you register or verify your mobile phone number on ConnectLn, you expressly consent to receive transactional one-time passcodes (OTP), security alerts, and call-link notifications via SMS or automated voice call from ConnectLn via our telecom provider (Twilio).
        </p>
        <ul className="list-disc pl-5 space-y-1 text-emerald-950">
          <li><strong>Message Frequency:</strong> Transactional only (sent upon sign-in, phone verification, or explicit user-initiated invite/call actions). Message &amp; data rates may apply.</li>
          <li><strong>Opt-Out &amp; Help:</strong> Reply <strong>STOP</strong> at any time to opt out of SMS messages, or reply <strong>HELP</strong> (or email <strong>asiedudanquah@gmail.com</strong>) for support.</li>
          <li><strong>Strict No-Sharing Commitment:</strong> Mobile phone numbers, SMS opt-in data, and verification consent records <strong>will NOT be sold, rented, or shared with third parties or affiliates for marketing or promotional purposes</strong>.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">4. Noctis AI, Voice Translation &amp; Sensitive Data</h2>
        <p>
          Prompts submitted to Ask Noctis, Noctis Frontiers briefings, and 46-language voice translation are processed solely to generate the requested output. Do not enter protected health information (PHI), classified government data, or third-party confidential data unless your organization has an executed Enterprise Agreement and Business Associate Agreement (BAA) with Expedite Consults, LLC. See our{" "}
          <Link href="/legal/disclaimers" className="font-semibold text-[#0A66C2] hover:underline">
            Noctis Professional Disclaimers
          </Link>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">5. Your Privacy Rights (CCPA / CPRA &amp; GDPR)</h2>
        <p>
          Depending on your jurisdiction, you have the right to access, correct, export, or delete your personal data, opt out of non-essential communications, and request account closure. To exercise any privacy right, email{" "}
          <a href="mailto:asiedudanquah@gmail.com" className="font-semibold text-[#0A66C2] hover:underline">
            asiedudanquah@gmail.com
          </a>{" "}
          with the subject line <em>&ldquo;ConnectLn Privacy Request.&rdquo;</em> We respond within 30 days.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">6. Data Security &amp; Retention</h2>
        <p>
          We use HTTPS/TLS encryption in transit, scoped access controls, and vetted cloud infrastructure providers (Vercel, Neon/PostgreSQL, Twilio, Stripe). We retain account records while your account is active and remove or anonymize data upon verified deletion request, except where retention is required by tax, anti-fraud, or legal obligations.
        </p>
      </section>
    </LegalPageShell>
  )
}
