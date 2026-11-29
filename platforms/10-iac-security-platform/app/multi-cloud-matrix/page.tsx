"use client";

import { ShieldCheck, Layers } from "lucide-react";

export default function MultiCloudMatrixPage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(244, 63, 94, 0.15)", border: "1px solid rgba(244, 63, 94, 0.4)", color: "#f43f5e", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <ShieldCheck size={13} />
          <span>MULTI-CLOUD COMPLIANCE MATRIX</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>AWS, Azure &amp; GCP Compliance Grid</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Unified regulatory mapping across CIS Benchmarks, SOC 2, HIPAA, and NIST 800-53.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Compliance Scorecard</h3>
        <div style={{ fontSize: 13, color: "#94a3b8" }}>AWS Well-Architected: 96% &middot; Azure CIS v2.0: 94% &middot; GCP SCC: 98%</div>
      </div>
    </div>
  );
}
