"use client";

import { Box, CheckCircle2 } from "lucide-react";

export default function HelmKustomizePage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(139, 92, 246, 0.15)", border: "1px solid rgba(139, 92, 246, 0.4)", color: "#c4b5fd", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <Box size={13} />
          <span>KUBERNETES MANIFEST SECURITY</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>Helm &amp; Kustomize Manifest Guard</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Scan Helm charts and K8s YAMLs for privileged containers, missing network policies, and RBAC privilege escalation.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Discovered Helm Charts</h3>
        <p style={{ fontSize: 13, color: "#94a3b8" }}>8 Helm charts validated with 100% compliance to Pod Security Standards (Restricted Profile).</p>
      </div>
    </div>
  );
}
