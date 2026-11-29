"use client";

import { Smartphone, Sparkles, ShieldCheck, Zap } from "lucide-react";

export default function Page() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(0, 240, 255, 0.15)", border: "1px solid rgba(0, 240, 255, 0.4)", color: "#00f0ff", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <Smartphone size={13} />
          <span>AXIOM MOBILE STUDIO</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>AndroidManifest.xml & Info.plist Security Inspector</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Enterprise Mobile AppSec SAST/DAST and Frida runtime instrumentation.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, padding: 22 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Binary Telemetry</h3>
        <p style={{ fontSize: 13, color: "#94a3b8" }}>340 Android and iOS packages indexed and decompiled.</p>
      </div>
    </div>
  );
}
