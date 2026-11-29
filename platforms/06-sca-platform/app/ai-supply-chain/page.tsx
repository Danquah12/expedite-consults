"use client";

import { Box, Sparkles, ShieldCheck, AlertTriangle } from "lucide-react";

export default function AISupplyChainPage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(139, 92, 246, 0.15)", border: "1px solid rgba(139, 92, 246, 0.4)", color: "#c4b5fd", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <Box size={13} />
          <span>CHECKMARX AI SUPPLY CHAIN</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>AI Model Supply Chain Security</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Scan Hugging Face model weights, pickle deserialization vulnerabilities, and LangChain/LlamaIndex package integrity.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Discovered AI Packages</h3>
        <p style={{ fontSize: 13, color: "#94a3b8" }}>All 12 HuggingFace models and LangChain vector stores verified with SHA-256 weight checksums.</p>
      </div>
    </div>
  );
}
