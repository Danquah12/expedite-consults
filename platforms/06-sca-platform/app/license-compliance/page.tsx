"use client";

import { FileText, ShieldAlert, CheckCircle2 } from "lucide-react";

export default function LicenseCompliancePage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(255, 107, 0, 0.15)", border: "1px solid rgba(255, 107, 0, 0.4)", color: "#ff6b00", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <FileText size={13} />
          <span>IP &amp; LICENSE GOVERNANCE</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>License Risk &amp; Compliance Studio</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Identify GPLv3/AGPL copyleft contamination risks and export certified CycloneDX and SPDX SBOMs.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>License Breakdown</h3>
        <div style={{ fontSize: 13, color: "#94a3b8" }}>MIT: 78% &middot; Apache-2.0: 18% &middot; BSD-3: 4% &middot; Copyleft Risks: 0%</div>
      </div>
    </div>
  );
}
