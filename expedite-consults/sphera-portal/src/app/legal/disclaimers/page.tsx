import React from "react"
import { LegalPageShell } from "@/components/legal/LegalPageShell"

export const metadata = {
  title: "Noctis Professional Disclaimers | ConnectLn",
  description:
    "Important clinical, engineering, quantitative finance, cybersecurity, and regulatory disclaimers for Noctis Frontiers and ConnectLn.",
}

export default function DisclaimersPage() {
  return (
    <LegalPageShell
      activeHref="/legal/disclaimers"
      badge="Professional Disclaimers"
      title="Noctis Frontiers & Platform Disclaimers"
      subtitle="Important scope limitations for clinical, hard-engineering, quantitative finance, cybersecurity, and regulatory decision-support modules."
    >
      <section className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/70 p-4">
        <h2 className="text-lg font-bold text-amber-950">1. Clinical, Medical &amp; Healthcare Disclaimer</h2>
        <p className="text-amber-950">
          Noctis Frontiers clinical modules (including Health-500 benchmarks, DICOM/CT imaging helpers, ICU ventilation, CRRT, PALS, sepsis, toxicology, pharmacology, and pharmacogenomics tools) and related documentary videos are provided strictly for <strong>educational, simulation, and clinical decision-support reference</strong>. They do <strong>NOT</strong> constitute medical advice, diagnosis, or treatment, and are <strong>NOT</strong> an FDA-cleared medical device. Licensed healthcare professionals remain solely responsible for independent clinical judgment and patient care. Do not upload identifiable Protected Health Information (PHI) unless covered by an executed HIPAA Business Associate Agreement (BAA).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">2. Engineering, Physics &amp; Industrial SCADA/PLC Disclaimer</h2>
        <p>
          Deterministic physics solvers (`NEC-001` through `NEC-020`), electrical/NEC briefings, and PLC/SCADA/robotics modules are analytical estimation and verification aids. All physical designs, structural loads, nuclear/energy thermal systems, high-voltage installations, and industrial control logic must be independently reviewed, tested, and stamped by a licensed Professional Engineer (PE) or qualified safety authority prior to fabrication, deployment, or energization.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">3. Financial, Quantitative Risk &amp; Investment Disclaimer</h2>
        <p>
          Quantitative Risk modules (Black-Scholes option pricing, Greeks, Monte Carlo VaR/CVaR, Markowitz efficient frontier) and market commentary are provided for informational and modeling purposes only and do <strong>NOT</strong> constitute investment, securities, tax, or fiduciary advice. Expedite Consults, LLC is not a registered broker-dealer or investment adviser.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-950">4. Legal, Regulatory &amp; Cybersecurity Disclaimer</h2>
        <p>
          FDA 510(k)/eSTAR checklists, HIPAA/EU AI Act/NIST RMF mappings, and cybersecurity defensive telemetry (CISA KEV, defensive auditing, PQC/ZK guidance) are informational compliance and defensive engineering aids and do <strong>NOT</strong> constitute formal legal representation. Offensive or security-testing modules are strictly restricted to authorized, owned, or explicitly contracted environments.
        </p>
      </section>
    </LegalPageShell>
  )
}
