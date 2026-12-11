import React from "react"
import { LegalPageShell } from "@/components/legal/LegalPageShell"

export const metadata = {
  title: "DMCA & Copyright Policy | ConnectLn",
  description:
    "Digital Millennium Copyright Act (17 U.S.C. § 512) takedown notice and counter-notification procedure for ConnectLn.",
}

export default function DmcaPage() {
  return (
    <LegalPageShell
      activeHref="/legal/dmca"
      badge="17 U.S.C. § 512 Safe Harbor"
      title="DMCA Copyright & Takedown Policy"
      subtitle="Procedure for reporting copyright infringement or submitting a counter-notification on ConnectLn."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">1. Respect for Intellectual Property</h2>
        <p>
          Expedite Consults, LLC respects the intellectual property rights of creators, publishers, and organizations, and responds expeditiously to valid notices of alleged copyright infringement in compliance with the U.S. Digital Millennium Copyright Act (<strong>17 U.S.C. § 512</strong>).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">2. Submitting a DMCA Takedown Notice</h2>
        <p>To request removal of allegedly infringing material hosted on ConnectLn, send a written notice to our Designated Copyright Agent containing:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Identification of the copyrighted work claimed to have been infringed.</li>
          <li>The exact URL or location on <strong>conectln.com</strong> of the material to be removed.</li>
          <li>Your full name, mailing address, telephone number, and email address.</li>
          <li>A statement that you have a good-faith belief that the disputed use is not authorized by the copyright owner, its agent, or the law.</li>
          <li>A statement, made under penalty of perjury, that the information in your notice is accurate and that you are the copyright owner or authorized to act on the owner&rsquo;s behalf, along with your physical or electronic signature.</li>
        </ul>
      </section>

      <section className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        <h2 className="text-lg font-bold text-zinc-950">3. Designated DMCA Copyright Agent</h2>
        <p>
          <strong>DMCA Designated Agent — Expedite Consults, LLC (ConnectLn)</strong>
          <br />
          Email:{" "}
          <a href="mailto:asiedudanquah@gmail.com" className="font-semibold text-[#0A66C2] hover:underline">
            asiedudanquah@gmail.com
          </a>{" "}
          (Subject: <em>DMCA Takedown Notice — ConnectLn</em>)
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">4. Repeat Infringer Policy</h2>
        <p>
          In appropriate circumstances, ConnectLn terminates the accounts of users who are determined to be repeat copyright infringers.
        </p>
      </section>
    </LegalPageShell>
  )
}
