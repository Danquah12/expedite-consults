"use client";

import Link from "next/link";
import { useState } from "react";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import {
  buildScanContract,
  type ScanIntegrityReport,
  type DimensionState,
} from "@/lib/scan-integrity-gate";

const DIM_COLOR: Record<DimensionState, string> = {
  PASS: "#1b4332",
  PARTIAL: "#b45309",
  FAIL: "#9e2a2b",
  NOT_ESTABLISHED: "#475569",
  NOT_EVALUATED: "#475569",
};

function Dim({ label, state, hint }: { label: string; state: DimensionState; hint: string }) {
  return (
    <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 10px", background: "#fff" }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.4 }}>
        {label}
      </div>
      <div style={{ fontFamily: "monospace", fontWeight: 800, fontSize: 13, color: DIM_COLOR[state] }}>{state}</div>
      <div style={{ fontSize: 10, color: "#64748b" }}>{hint}</div>
    </div>
  );
}

/**
 * Rendered INSTEAD of the report body whenever the scan integrity gate blocks. No risk score, finding dossier,
 * SARIF or "valid / reconciled" statement can appear from this path.
 */
export default function ScanIntegrityBlockedPanel({
  integrity,
  onLoadReferenceFixture,
}: {
  integrity: ScanIntegrityReport;
  onLoadReferenceFixture: () => void;
}) {
  const [showContract, setShowContract] = useState(true);
  const contract = JSON.stringify(buildScanContract(integrity), null, 2);

  return (
    <main style={{ maxWidth: 980, margin: "0 auto", padding: "28px 20px", fontFamily: "system-ui, sans-serif" }}>
      <Link href="/scan" style={{ fontSize: 12, color: "#475569", display: "inline-flex", gap: 6, alignItems: "center" }}>
        <ArrowLeft size={14} /> Back to scan workspace
      </Link>

      <div
        role="alert"
        data-testid="scan-integrity-blocked"
        style={{ marginTop: 14, border: "2px solid #9e2a2b", background: "#fef2f2", borderRadius: 12, padding: 18 }}
      >
        <div style={{ display: "flex", gap: 10, alignItems: "center", color: "#9e2a2b" }}>
          <ShieldAlert size={22} />
          <h1 style={{ margin: 0, fontSize: 20 }}>Report withheld — {integrity.verdict}</h1>
        </div>
        <p style={{ margin: "10px 0 0", fontSize: 13, color: "#450a0a" }}>{integrity.releaseDecisionReason}</p>
        <p style={{ margin: "8px 0 0", fontSize: 12, color: "#7f1d1d" }}>
          No risk score, finding dossier, SARIF export or &quot;valid / reconciled&quot; attestation is produced for a scan whose
          source acquisition or provenance verification failed. The bundled demonstration corpus is never substituted
          for a real scan.
        </p>
      </div>

      <section style={{ marginTop: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10 }}>
        <Dim label="Cryptographic integrity" state={integrity.integrity.cryptographic} hint="Evidence-record signatures (not evaluated by this gate)" />
        <Dim label="Semantic integrity" state={integrity.integrity.semantic} hint="Findings agree with acquired source" />
        <Dim label="Execution integrity" state={integrity.integrity.execution} hint="Scan completion gate / ledger" />
        <Dim label="Coverage integrity" state={integrity.integrity.coverage} hint="Eligible files acquired & analyzed" />
      </section>

      <section style={{ marginTop: 18, fontSize: 13 }}>
        <table style={{ borderCollapse: "collapse", width: "100%", background: "#fff" }}>
          <tbody>
            {[
              ["Target repository", integrity.targetRepository],
              ["Acquisition mode", integrity.acquisitionMode],
              ["Eligible / acquired source files", `${integrity.execution.eligibleSourceFiles} / ${integrity.execution.acquiredSourceFiles}`],
              ["Lines analyzed", String(integrity.execution.linesAnalyzed)],
              ["Completion gate", `${integrity.execution.completionStatus} (passed=${String(integrity.execution.completionGatePassed)})`],
              ["Findings reported by scanner", String(integrity.reportedFindingCount)],
              ["Findings quarantined", String(integrity.quarantined.length)],
              ["Repository risk", integrity.risk.status],
              ["Production risk", integrity.risk.productionRisk],
              ["Release decision", integrity.releaseDecision],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ border: "1px solid #e2e8f0", padding: "6px 10px", fontWeight: 700, width: 280 }}>{k}</td>
                <td style={{ border: "1px solid #e2e8f0", padding: "6px 10px", fontFamily: "monospace" }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {integrity.quarantined.length > 0 && (
        <section style={{ marginTop: 18 }}>
          <h2 style={{ fontSize: 15 }}>Quarantined candidate findings ({integrity.quarantined.length})</h2>
          <div style={{ maxHeight: 260, overflow: "auto", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 11 }}>
              <tbody>
                {integrity.quarantined.map((q) => (
                  <tr key={`${q.id}-${q.file}-${q.line}`}>
                    <td style={{ padding: "4px 8px", fontFamily: "monospace", fontWeight: 700 }}>{q.id}</td>
                    <td style={{ padding: "4px 8px", fontFamily: "monospace" }}>{q.file}:{q.line}</td>
                    <td style={{ padding: "4px 8px", fontFamily: "monospace", color: "#9e2a2b" }}>{q.code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section style={{ marginTop: 18 }}>
        <button
          type="button"
          onClick={() => setShowContract((v) => !v)}
          style={{ fontSize: 12, padding: "4px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
        >
          {showContract ? "Hide" : "Show"} canonical scan contract (JSON)
        </button>
        {showContract && (
          <pre style={{ marginTop: 8, background: "#0f172a", color: "#e2e8f0", padding: 12, borderRadius: 8, fontSize: 11, overflow: "auto" }}>
            {contract}
          </pre>
        )}
      </section>

      <section style={{ marginTop: 22, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link
          href="/scan"
          style={{ background: "#7c2d12", color: "#fff", padding: "8px 14px", borderRadius: 8, fontSize: 13, fontWeight: 700, textDecoration: "none" }}
        >
          Run a new scan
        </Link>
        <button
          type="button"
          onClick={onLoadReferenceFixture}
          style={{ padding: "8px 14px", borderRadius: 8, fontSize: 13, border: "1px solid #94a3b8", background: "#fff", cursor: "pointer" }}
        >
          Load labelled reference fixture (demonstration only — not a scan)
        </button>
      </section>
    </main>
  );
}
