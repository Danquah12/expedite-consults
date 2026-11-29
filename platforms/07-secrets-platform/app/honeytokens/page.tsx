"use client";

import { Lock, Sparkles, ShieldAlert, CheckCircle2 } from "lucide-react";

export default function HoneytokensPage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(255, 107, 0, 0.15)", border: "1px solid rgba(255, 107, 0, 0.4)", color: "#ff6b00", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <Lock size={13} />
          <span>ACTIVE DECEPTION GRID</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>Honeytokens &amp; Canary Trap Studio</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Plant high-fidelity decoy AWS, Stripe, and Database credentials across repositories to detect adversary intrusion in real-time.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Active Canary Grid</h3>
        <p style={{ fontSize: 13, color: "#94a3b8" }}>12 Honeytokens armed across 8 repositories. Zero adversary interactions in the last 24h.</p>
      </div>
    </div>
  );
}
