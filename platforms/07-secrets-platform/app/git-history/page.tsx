"use client";

import { useState } from "react";
import { GitBranch, ShieldAlert, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";

export default function GitHistoryPage() {
  const commits = [
    {
      hash: "b49f018e",
      branch: "feat/payment-gateway (deleted)",
      author: "alex@company.io",
      date: "6 months ago",
      secret: "AWS Secret Access Key",
      entropy: "5.84",
      status: "EXPOSED IN REFLOG"
    },
    {
      hash: "782ca19d",
      branch: "origin/main",
      author: "sam@company.io",
      date: "2 days ago",
      secret: "OpenAI API Key (sk-proj-...)",
      entropy: "5.91",
      status: "ACTIVE LEAK"
    },
    {
      hash: "a310de44",
      branch: "fix/auth-jwt",
      author: "sarah@company.io",
      date: "1 month ago",
      secret: "Stripe Live Secret Key (rk_live_...)",
      entropy: "5.68",
      status: "AUTO-REVOKED"
    }
  ];

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(0, 240, 255, 0.15)", border: "1px solid rgba(0, 240, 255, 0.4)", color: "#00f0ff", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <GitBranch size={13} />
          <span>DEEP REFLOG &amp; GIT ANCESTRY</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>Deep Git History &amp; Reflog Scanner</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Uncover secrets committed in historical git commits, unmerged pull requests, dangling reflog blobs, and deleted branches.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>Discovered Historical Git Secrets</h2>
          <span style={{ fontSize: 12, color: "#00f0ff", fontWeight: 700 }}>3 Exposed Commits</span>
        </div>

        <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {commits.map((c, i) => (
            <div key={i} style={{ background: "rgba(21, 13, 56, 0.7)", border: "1px solid rgba(139, 92, 246, 0.25)", borderRadius: 10, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd", fontFamily: "monospace" }}>{c.hash}</span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: "#f8fafc" }}>{c.secret}</span>
                </div>
                <span style={{ fontSize: 10.5, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: c.status === "ACTIVE LEAK" ? "rgba(244, 63, 94, 0.2)" : "rgba(16, 185, 129, 0.2)", color: c.status === "ACTIVE LEAK" ? "#f43f5e" : "#10b981" }}>
                  {c.status}
                </span>
              </div>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>
                Branch: <span style={{ color: "#cbd5e1" }}>{c.branch}</span> &middot; Author: <span style={{ color: "#cbd5e1" }}>{c.author}</span> &middot; Date: <span style={{ color: "#cbd5e1" }}>{c.date}</span> &middot; Shannon Entropy: <span style={{ color: "#00f0ff" }}>{c.entropy}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
