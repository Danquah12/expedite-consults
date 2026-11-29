"use client";

import { useState } from "react";
import { Zap, GitPullRequest, CheckCircle2 } from "lucide-react";

export default function AutoUpgradePage() {
  const [prCreated, setPrCreated] = useState(false);

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.4)", color: "#10b981", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <Zap size={13} />
          <span>SAFE UPGRADE ENGINE</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>1-Click Safe Package Upgrade &amp; PR Studio</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Minimum safe SemVer updates that fix CVEs without introducing breaking API changes.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>axios: 1.6.0 &rarr; 1.7.4</h3>
            <p style={{ fontSize: 12.5, color: "#10b981" }}>Fixes CVE-2024-38816 &middot; Zero Breaking Changes</p>
          </div>

          <button
            onClick={() => setPrCreated(true)}
            style={{
              background: prCreated ? "#10b981" : "linear-gradient(135deg, #8b5cf6, #ff6b00)",
              color: "#ffffff",
              border: "none",
              padding: "8px 16px",
              borderRadius: 6,
              fontSize: 12.5,
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6
            }}
          >
            <GitPullRequest size={14} />
            <span>{prCreated ? "PR #88 Dispatched to GitHub" : "Create 1-Click Upgrade PR"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
