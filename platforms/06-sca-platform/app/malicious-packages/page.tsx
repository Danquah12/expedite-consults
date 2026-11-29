"use client";

import { useState } from "react";
import { ShieldAlert, AlertTriangle, ArrowRight, CheckCircle2, ShieldCheck, Terminal } from "lucide-react";

export default function MaliciousPackagesPage() {
  const malPackages = [
    {
      id: "MAL-01",
      name: "cross-env-load",
      ecosystem: "npm",
      attackVector: "Typo-squat of 'cross-env'",
      threat: "Exfiltrates .env API tokens to dynamic DNS C2 during postinstall script",
      status: "BLOCKED & QUARANTINED",
      severity: "CRITICAL"
    },
    {
      id: "MAL-02",
      name: "colors-support-extra",
      ecosystem: "npm",
      attackVector: "Protestware / DoS Payload",
      threat: "Infinite loop triggered if host machine locale is set to targeted geopolitical regions",
      status: "BLOCKED",
      severity: "HIGH"
    },
    {
      id: "MAL-03",
      name: "requests-urllib3-patch",
      ecosystem: "PyPI",
      attackVector: "Account Takeover / Stolen Token",
      threat: "Reverse shell spawned via socket.socket() when import requests is invoked",
      status: "BLOCKED & REPORTED",
      severity: "CRITICAL"
    }
  ];

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 30 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 4, background: "rgba(244, 63, 94, 0.15)", border: "1px solid rgba(244, 63, 94, 0.4)", color: "#f43f5e", fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
          <ShieldAlert size={13} />
          <span>CHECKMARX MALICIOUS PACKAGE PROTECTION</span>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>Malicious Package &amp; Typo-squat Guard</h1>
        <p style={{ fontSize: 14, color: "#94a3b8" }}>
          Heuristic behavioral detection of malicious open-source packages before they execute on developer workstations or CI/CD runners.
        </p>
      </div>

      <div style={{ background: "rgba(14, 8, 38, 0.8)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>Quarantined Malicious Packages</h2>
          <span style={{ fontSize: 12, color: "#f43f5e", fontWeight: 700 }}>3 Active Interceptions</span>
        </div>

        <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {malPackages.map(p => (
            <div key={p.id} style={{ background: "rgba(21, 13, 56, 0.7)", border: "1px solid rgba(244, 63, 94, 0.3)", borderRadius: 10, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: "rgba(244, 63, 94, 0.2)", color: "#f43f5e" }}>{p.id}</span>
                  <span style={{ fontSize: 15, fontWeight: 900, color: "#ffffff", fontFamily: "monospace" }}>{p.name} ({p.ecosystem})</span>
                </div>
                <span style={{ fontSize: 10.5, fontWeight: 800, padding: "3px 8px", borderRadius: 4, background: "rgba(244, 63, 94, 0.2)", color: "#f43f5e" }}>
                  {p.status}
                </span>
              </div>
              <div style={{ fontSize: 12.5, color: "#cbd5e1", marginBottom: 6 }}>
                <strong>Attack Vector: </strong> <span style={{ color: "#ff6b00" }}>{p.attackVector}</span>
              </div>
              <div style={{ fontSize: 12, color: "#94a3b8", background: "rgba(7, 4, 20, 0.6)", padding: "8px 12px", borderRadius: 6 }}>
                {p.threat}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
