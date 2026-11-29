"use client";

import { useState } from "react";
import { ShieldAlert, CheckCircle2, Zap, ArrowRight } from "lucide-react";

export default function KeyRevocationPage() {
  const [revoked, setRevoked] = useState(false);

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(244, 63, 94, 0.15)", border: "1px solid rgba(244, 63, 94, 0.4)", color: "#f43f5e", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <ShieldAlert size={13} />
          <span>AUTO-KILL REVOCATION PIPELINE</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>Automated Provider Revocation &amp; Rotation</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Trigger immediate API revocation webhooks for AWS, GitHub, GCP, Stripe, and OpenAI to kill leaked tokens in sub-milliseconds.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>AWS Access Key: AKIAIOSFODNN7EXAMPLE</h3>
            <p style={{ fontSize: 12.5, color: "#f43f5e" }}>Detected in public GitHub commit &middot; Privilege: AdministratorAccess</p>
          </div>

          <button
            onClick={() => setRevoked(true)}
            style={{
              background: revoked ? "#10b981" : "linear-gradient(135deg, #f43f5e, #ff6b00)",
              color: "#ffffff",
              border: "none",
              padding: "10px 18px",
              borderRadius: 6,
              fontSize: 12.5,
              fontWeight: 900,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6
            }}
          >
            <Zap size={14} />
            <span>{revoked ? "Revoked & Key Deactivated in AWS" : "Execute 1-Click Revocation"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
