"use client";

import { useState } from "react";
import { GitBranch, ShieldCheck, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function DependencyGraphPage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(0, 240, 255, 0.15)", border: "1px solid rgba(0, 240, 255, 0.4)", color: "#00f0ff", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <GitBranch size={13} />
          <span>CALL-GRAPH REACHABILITY DAG</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>Transitive Dependency Reachability Visualizer</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Tracing whether vulnerable open-source functions in transitive sub-dependencies are directly callable from your application root.
        </p>
      </div>

      <div style={{
        background: "rgba(14, 8, 38, 0.9)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        padding: 24,
        overflowX: "auto"
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minWidth: 800, gap: 16 }}>
          <div style={{ padding: "16px 20px", borderRadius: 12, background: "rgba(139, 92, 246, 0.15)", border: "1px solid #8b5cf6", textAlign: "center" }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#c4b5fd" }}>YOUR APP ENTRY</div>
            <div style={{ fontSize: 13, fontWeight: 900, color: "#ffffff", marginTop: 4 }}>app.ts:L18</div>
            <div style={{ fontSize: 10.5, color: "#94a3b8" }}>expressApp.listen()</div>
          </div>

          <div style={{ color: "#00f0ff", fontSize: 20, fontWeight: 900 }}>&rarr;</div>

          <div style={{ padding: "16px 20px", borderRadius: 12, background: "rgba(0, 240, 255, 0.15)", border: "1px solid #00f0ff", textAlign: "center" }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#00f0ff" }}>DIRECT DEPENDENCY</div>
            <div style={{ fontSize: 13, fontWeight: 900, color: "#ffffff", marginTop: 4 }}>axios@1.6.0</div>
            <div style={{ fontSize: 10.5, color: "#10b981" }}>Calls: axios.get()</div>
          </div>

          <div style={{ color: "#00f0ff", fontSize: 20, fontWeight: 900 }}>&rarr;</div>

          <div style={{ padding: "16px 20px", borderRadius: 12, background: "rgba(16, 185, 129, 0.15)", border: "1px solid #10b981", textAlign: "center" }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#10b981" }}>TRANSITIVE (SAFE)</div>
            <div style={{ fontSize: 13, fontWeight: 900, color: "#ffffff", marginTop: 4 }}>follow-redirects@1.15.4</div>
            <div style={{ fontSize: 10.5, color: "#10b981" }}>Vulnerable method not invoked</div>
          </div>
        </div>
      </div>
    </div>
  );
}
