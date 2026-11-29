"use client";

import { Terminal, ShieldCheck } from "lucide-react";

export default function PreCommitSentinelPage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(139, 92, 246, 0.15)", border: "1px solid rgba(139, 92, 246, 0.4)", color: "#c4b5fd", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <Terminal size={13} />
          <span>PRE-COMMIT HOOKS</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>Pre-Commit Sentinel &amp; IDE Gatekeeper</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Stop leaks before they reach git remote with sub-millisecond local pre-commit hooks and CI/CD policy gates.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Install One-Liner</h3>
        <pre style={{ background: "#070414", padding: 12, borderRadius: 6, color: "#00f0ff", fontSize: 12, fontFamily: "monospace" }}>
npx @axiom/secrets-sentinel install-hook
        </pre>
      </div>
    </div>
  );
}
