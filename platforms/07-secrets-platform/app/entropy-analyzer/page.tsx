"use client";

import { Zap, Activity } from "lucide-react";

export default function EntropyAnalyzerPage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.4)", color: "#10b981", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <Zap size={13} />
          <span>SHANNON ENTROPY ML</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>Shannon &amp; Kolmogorov Entropy Analyzer</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Distinguish real high-entropy crypto keys from UUIDs, hashes, and unit test mocks.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Entropy Thresholds</h3>
        <div style={{ fontSize: 13, color: "#94a3b8" }}>Base64 Threshold: 4.5 &middot; Hex Threshold: 3.2 &middot; Current Precision: 99.8%</div>
      </div>
    </div>
  );
}
