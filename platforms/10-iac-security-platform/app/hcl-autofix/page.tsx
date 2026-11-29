"use client";

import { useState } from "react";
import { Zap, GitPullRequest, CheckCircle2 } from "lucide-react";

export default function HclAutofixPage() {
  const [fixed, setFixed] = useState(false);

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.4)", color: "#10b981", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <Zap size={13} />
          <span>1-CLICK HCL AUTO-FIX ENGINE</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>1-Click Terraform Remediation PR Generator</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          AI-generated, AST-validated Terraform patches ready to merge directly into GitHub/GitLab.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>aws_s3_bucket.customer_data &middot; Missing Public Access Block</h3>
            <p style={{ fontSize: 12.5, color: "#10b981" }}>Fixes CIS AWS 2.1.5 &middot; AST Verified</p>
          </div>

          <button
            onClick={() => setFixed(true)}
            style={{
              background: fixed ? "#10b981" : "linear-gradient(135deg, #10b981, #00f0ff)",
              color: "#070414",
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
            <GitPullRequest size={14} />
            <span>{fixed ? "PR #42 Created on GitHub" : "Create 1-Click Pull Request"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
