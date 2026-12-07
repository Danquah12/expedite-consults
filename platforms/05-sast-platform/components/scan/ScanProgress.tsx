"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  GitCommit,
  Printer,
  ArrowRight,
  Database,
  Crosshair,
  RefreshCw,
  ShieldAlert,
  Layers,
  Clock,
  Pause,
  Play,
  XCircle,
  ShieldCheck,
} from "lucide-react";
import type { AttachedSourceFile, DastLaunchConfig } from "./RepoInput";
import type { LiveScanTelemetry } from "@/lib/enterprise-sast-engine";
import { getCapabilityMatrixSummary } from "@/lib/capability-matrix";
import { clearActiveScanSession } from "@/lib/live-sast-scanner";
import type { SASTFinding } from "@/types/sast";

interface ClientJobProgress {
  phase: string;
  pct: number;
  filesDiscovered: number;
  filesEligible: number;
  filesAcquired: number;
  filesAnalyzed: number;
  filesExcluded: number;
  filesFailed: number;
  filesPending: number;
  cursorOffset: number;
  batchLimit: number;
  currentBatchNumber: number;
  elapsedMs: number;
  retries: number;
}

const ENGINE_DETAILS_MAP: Record<string, { color: string; label: string }> = {
  "XTRIKE XQL":          { color: "#8b4528", label: "Executing XQL AST queries, Best Fix Location (BFL) & PCI/NIST mapping..." },
  "XTRIKE DeepFlow":     { color: "#8b4528", label: "Tracing DeepFlow source-to-sink taint paths & second-order re-enumeration..." },
  "XTRIKE StructSCA":    { color: "#8b4528", label: "Running 5 Core Analyzers (Dataflow, Control Flow, Structural, Config, Semantic)..." },
  "XTRIKE AST-Query":    { color: "#8b4528", label: "Correlating AST sinks with GitHub GHSA, SearchSploit & Google OSV..." },
  "XTRIKE PatternGuard": { color: "#8b4528", label: "Dispatching 400 OWASP / NIST / CWE / PTES Re-Penetration plugins..." },
  "XTRIKE DepGuard":     { color: "#e2853b", label: "Querying live Google OSV.dev, GitHub GHSA & NVD CVE dependency databases..." },
};

const SEVEN_DEEP_PHASES = [
  {
    id: 1,
    title: "1. Deep AST & Surface Enumeration",
    sub: "Pass-1 full repository tree, entrypoint routes, controllers & AST sink indexing",
    threshold: 14,
  },
  {
    id: 2,
    title: "2. GitHub · SearchSploit · Google DB Correlation",
    sub: "Cross-referencing GHSA, SearchSploit EDB, Google OSV/Project Zero, CISA KEV & VulnDB",
    threshold: 30,
  },
  {
    id: 3,
    title: "3. Initial Controlled Penetration Probing",
    sub: "Safe sandbox boundary verification, auth check & sanitizer bypass probing",
    threshold: 46,
  },
  {
    id: 4,
    title: "4. Post-Pivot Second-Order Re-Enumeration",
    sub: "Re-enumerating internal services, DB credential tables & second-order sinks",
    threshold: 64,
  },
  {
    id: 5,
    title: "5. Chained Re-Penetration Verification",
    sub: "Executing multi-step chained exploitability proofs across unlocked internal surfaces",
    threshold: 80,
  },
  {
    id: 6,
    title: "6. Post-Exploitation Blast Radius Modeling",
    sub: "Calculating privilege escalation level, lateral movement paths & data exfiltration scope",
    threshold: 93,
  },
  {
    id: 7,
    title: "7. Dossier & Printable Report Compilation",
    sub: "Assembling full multi-standard SARIF 2.1.0 & printable executive/technical audit report",
    threshold: 100,
  },
];

type ScanExecutionMode =
  | "COMPREHENSIVE_SAST"
  | "DEEP_SECURITY_ASSESSMENT"
  | "RAPID_SECURITY_SCAN"
  | "AUTHORIZED_DAST";

type Props = {
  repo: string;
  branch?: string;
  commitSha?: string;
  language: string;
  engines: string[];
  attachedFiles?: AttachedSourceFile[];
  initialMode?: ScanExecutionMode;
  dastConfig?: DastLaunchConfig;
  onComplete: (telemetry?: LiveScanTelemetry) => void;
};

export default function ScanProgress({
  repo,
  branch = "main",
  commitSha = "a4f92c81e03b4d12",
  language,
  engines,
  attachedFiles = [],
  initialMode = "COMPREHENSIVE_SAST",
  dastConfig,
  onComplete,
}: Props) {
  const activeEngines =
    engines.length > 0
      ? engines
      : [
          "XTRIKE XQL",
          "XTRIKE DeepFlow",
          "XTRIKE StructSCA",
          "XTRIKE AST-Query",
          "XTRIKE PatternGuard",
          "XTRIKE DepGuard",
        ];

  const [executionCategory, setExecutionCategory] = useState<ScanExecutionMode>(initialMode);
  const [overallPct, setOverallPct] = useState(0);
  const [logs, setLogs] = useState<string[]>([
    `[RESET]     Cleared previous scan session state and findings buffer...`,
    `[DISPATCH]  Executing ${executionCategory} pipeline for ${repo} (${language} AST · Non-Truncated Acquirer)...`,
  ]);
  const [telemetryData, setTelemetryData] = useState<LiveScanTelemetry | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [filesScanned, setFilesScanned] = useState(0);
  const [totalFiles, setTotalFiles] = useState(attachedFiles.length);
  const [resolvedCommit, setResolvedCommit] = useState(commitSha.slice(0, 8));
  const [isCompleted, setIsCompleted] = useState(false);
  const [startedAtIso, setStartedAtIso] = useState<string>(() => new Date().toISOString());
  const [completedAtIso, setCompletedAtIso] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobProgress, setJobProgress] = useState<ClientJobProgress | null>(null);
  const [persistenceMode, setPersistenceMode] = useState<string>("filesystem-tmp");
  const [isPaused, setIsPaused] = useState(false);

  const isPausedRef = useRef(false);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const formatTimestampBadge = (iso?: string | null) => {
    if (!iso) return "In Progress…";
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return iso;
    const d = new Date(ms);
    const localTime = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const utcIso = d.toISOString().replace(/\.\d{3}Z$/, "Z");
    return `${localTime} (${utcIso})`;
  };

  // Execute real resumable checkpointed pipeline via /api/scan/jobs (ZERO fake % timers)
  useEffect(() => {
    let cancelled = false;
    const freshStartIso = new Date().toISOString();
    clearActiveScanSession();
    setTelemetryData(null);
    setScanError(null);
    setJobId(null);
    setJobProgress(null);
    setIsPaused(false);
    setOverallPct(0);
    setFilesScanned(0);
    setTotalFiles(attachedFiles.length);
    setIsCompleted(false);
    setStartedAtIso(freshStartIso);
    setCompletedAtIso(null);
    setElapsedSeconds(0);
    setLogs([
      `[RESET]     Cleared previous scan session state at ${freshStartIso}...`,
      `[QUEUE]     Enqueuing persistent ${executionCategory} job for ${repo} (${language})...`,
    ]);

    // Wall-clock stopwatch only — NEVER increments percentage synthetically
    const stopwatch = setInterval(() => {
      if (cancelled || isPausedRef.current) return;
      setElapsedSeconds(Number(((Date.now() - Date.parse(freshStartIso)) / 1000).toFixed(1)));
    }, 500);

    const runCheckpointedSteps = async (activeJobId: string) => {
      const batchLimit =
        attachedFiles.length > 0 ||
        executionCategory === "RAPID_SECURITY_SCAN" ||
        executionCategory === "AUTHORIZED_DAST"
          ? 0
          : 220;

      while (!cancelled) {
        if (isPausedRef.current) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }

        const stepRes = await fetch("/api/scan/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "step",
            jobId: activeJobId,
            batchLimit,
            includeResult: true,
          }),
        });
        const stepPayload = await stepRes.json();
        if (!stepRes.ok) {
          throw new Error(stepPayload?.error || `HTTP ${stepRes.status}`);
        }
        if (cancelled) return;

        if (stepPayload.progress) {
          setJobProgress(stepPayload.progress);
          setOverallPct(stepPayload.progress.pct ?? 0);
          setFilesScanned(stepPayload.progress.filesAnalyzed ?? 0);
          setTotalFiles(stepPayload.progress.filesEligible ?? 0);
        }
        if (stepPayload.persistenceMode) {
          setPersistenceMode(stepPayload.persistenceMode);
        }

        const stepTelemetry = stepPayload.fullResult as LiveScanTelemetry | undefined;
        if (stepTelemetry) {
          const curDur =
            typeof stepTelemetry.durationSeconds === "number"
              ? stepTelemetry.durationSeconds
              : Number(((Date.now() - Date.parse(freshStartIso)) / 1000).toFixed(2));
          const enriched: LiveScanTelemetry = {
            ...stepTelemetry,
            startedAt: stepTelemetry.startedAt || freshStartIso,
            completedAt: stepTelemetry.completedAt || new Date().toISOString(),
            durationSeconds: curDur,
            scannedAt: stepTelemetry.completedAt || new Date().toISOString(),
          };
          setTelemetryData(enriched);
          setResolvedCommit((stepTelemetry.commitSha || commitSha).slice(0, 8));
          setFilesScanned(stepTelemetry.executionLedger?.filesAnalyzed ?? stepTelemetry.filesScanned ?? 0);
          setTotalFiles(stepTelemetry.executionLedger?.totalEligibleFiles ?? stepTelemetry.filesScanned ?? 0);
          if (Array.isArray(stepTelemetry.logs)) {
            setLogs(stepTelemetry.logs);
          }
        }

        if (stepPayload.status === "PAUSED") {
          setIsPaused(true);
          continue;
        }

        const isDoneStatus =
          stepPayload.status !== "QUEUED" && stepPayload.status !== "RUNNING";
        if (isDoneStatus) {
          clearInterval(stopwatch);
          const doneIso = stepPayload.completedAtIso || new Date().toISOString();
          setCompletedAtIso(doneIso);
          if (stepTelemetry) {
            const finalDur =
              typeof stepTelemetry.durationSeconds === "number"
                ? stepTelemetry.durationSeconds
                : Number(((Date.now() - Date.parse(freshStartIso)) / 1000).toFixed(2));
            setElapsedSeconds(finalDur);
            try {
              clearActiveScanSession();
              const finalRecord = { ...stepTelemetry, startedAt: stepTelemetry.startedAt || freshStartIso, completedAt: doneIso, durationSeconds: finalDur, scannedAt: doneIso };
              sessionStorage.setItem("xtrike_live_sast_scan_v1", JSON.stringify(finalRecord));
              localStorage.setItem("xtrike_live_sast_scan_v1", JSON.stringify(finalRecord));
              window.dispatchEvent(new Event("xtrike-scan-updated"));
            } catch {
              // ignore storage quota errors
            }
          }
          setOverallPct(stepPayload.progress?.pct ?? 100);
          setIsCompleted(true);
          if (stepPayload.status === "FAILED") {
            setScanError(stepPayload.error || "Assessment job failed.");
          }
          return;
        }
      }
    };

    async function startCheckpointedJob() {
      try {
        const enqueueRes = await fetch("/api/scan/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            repoUrl: repo,
            branch,
            commitSha,
            language,
            engines: activeEngines,
            attachedFiles,
            executionCategory,
            allowSyntheticSeedFallback: false,
            includeSyntheticHypotheses: false,
            runRuntimeValidation: executionCategory === "DEEP_SECURITY_ASSESSMENT",
            ...(dastConfig?.dastTargetUrl
              ? {
                  dastTargetUrl: dastConfig.dastTargetUrl,
                  dastAuthorized: Boolean(dastConfig.dastAuthorized),
                  dastMaxPages: dastConfig.dastMaxPages,
                  dastActiveProbing: dastConfig.dastActiveProbing,
                  dastBearerToken: dastConfig.dastBearerToken,
                  dastAuthCookie: dastConfig.dastAuthCookie,
                }
              : executionCategory === "AUTHORIZED_DAST"
              ? {
                  dastTargetUrl: repo,
                  dastAuthorized: Boolean(dastConfig?.dastAuthorized),
                  dastMaxPages: dastConfig?.dastMaxPages ?? 8,
                  dastActiveProbing: dastConfig?.dastActiveProbing ?? true,
                }
              : {}),
            startedAt: freshStartIso,
          }),
        });
        const queuedJob = await enqueueRes.json();
        if (!enqueueRes.ok || !queuedJob?.jobId) {
          throw new Error(queuedJob?.error || `HTTP ${enqueueRes.status}`);
        }
        if (cancelled) return;
        setJobId(queuedJob.jobId);
        if (queuedJob.persistenceMode) setPersistenceMode(queuedJob.persistenceMode);
        if (queuedJob.progress) setJobProgress(queuedJob.progress);
        setLogs((prev) => [
          ...prev,
          `[JOB]       Assigned persistent jobId=${queuedJob.jobId} (storage=${queuedJob.persistenceMode || "filesystem-tmp"})`,
        ]);
        await runCheckpointedSteps(queuedJob.jobId);
      } catch (err: any) {
        clearInterval(stopwatch);
        if (!cancelled) {
          const msg = err?.message || "Backend scan request failed";
          setScanError(msg);
          setIsCompleted(true);
          setLogs((prev) => [
            ...prev,
            `[FAIL-CLOSED] Assessment aborted or incomplete: ${msg}. Synthetic fallback is disabled.`,
          ]);
        }
      }
    }

    startCheckpointedJob();
    return () => {
      cancelled = true;
      clearInterval(stopwatch);
    };
  }, [repo, branch, commitSha, language, attachedFiles, executionCategory]);

  const handlePauseResume = async () => {
    if (!jobId || isCompleted) return;
    const action = isPaused ? "resume" : "pause";
    setIsPaused(!isPaused);
    try {
      await fetch("/api/scan/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, action }),
      });
    } catch {
      // ignore network jitter; state reconciles on next step
    }
  };

  const handleCancelJob = async () => {
    if (!jobId || isCompleted) return;
    setIsPaused(false);
    try {
      await fetch("/api/scan/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, action: "cancel" }),
      });
      setIsCompleted(true);
      setScanError("Assessment cancelled by operator at checkpoint.");
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  const capabilityMatrix = getCapabilityMatrixSummary();
  const allFindings: SASTFinding[] = telemetryData?.findings || [];
  const visibleFindingsCount = isCompleted
    ? allFindings.length
    : allFindings.length > 0
    ? allFindings.length
    : 0;
  const visibleFindings = allFindings.slice(0, visibleFindingsCount);

  const pass1Count = visibleFindings.filter(
    (f) => !f.id.startsWith("RE-ENUM-")
  ).length;
  const reEnumCount = visibleFindings.filter((f) =>
    f.id.startsWith("RE-ENUM-")
  ).length;

  const activePhase =
    SEVEN_DEEP_PHASES.find((p) => overallPct <= p.threshold) ||
    SEVEN_DEEP_PHASES[SEVEN_DEEP_PHASES.length - 1];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      {/* Top Pacing & Status Control Banner */}
      <div
        style={{
          background: "var(--background)",
          border: `1.5px solid ${isCompleted ? "#46a36e" : "#8b4528"}`,
          borderRadius: 14,
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 4,
              }}
            >
              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 800,
                  background: scanError
                    ? "rgba(229, 72, 77, 0.14)"
                    : isCompleted
                      ? telemetryData?.executionLedger?.completionGatePassed !== false
                        ? "rgba(70, 163, 110, 0.15)"
                        : "rgba(226, 133, 59, 0.16)"
                      : "#f4e5dc",
                  color: scanError
                    ? "#9e2a2b"
                    : isCompleted
                      ? telemetryData?.executionLedger?.completionGatePassed !== false
                        ? "#2d6a4f"
                        : "#9a4a12"
                      : "#8b4528",
                  border: `1px solid ${
                    scanError
                      ? "#9e2a2b"
                      : isCompleted
                        ? telemetryData?.executionLedger?.completionGatePassed !== false
                          ? "#46a36e"
                          : "#e2853b"
                        : "#8b4528"
                  }`,
                }}
              >
                {scanError
                  ? `✗ FAILED (FAIL-CLOSED)`
                  : isCompleted
                    ? `${telemetryData?.executionLedger?.completionGatePassed !== false ? "✓" : "⚠"} ${telemetryData?.executionLedger?.completionStatus || "COMPLETED"} (${executionCategory})`
                    : `⟳ EXECUTING ${executionCategory}`}
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontFamily: "monospace",
                  color: "var(--muted)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <GitCommit size={13} color="#8b4528" />
                {repo} @ {resolvedCommit}
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontFamily: "monospace",
                  color: "#5c5349",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: "2px 8px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <Clock size={12} color="#8b4528" />
                Started: {formatTimestampBadge(startedAtIso)} &middot;{" "}
                {isCompleted && completedAtIso
                  ? `Completed: ${formatTimestampBadge(completedAtIso)} (${elapsedSeconds}s)`
                  : `Elapsed: ${elapsedSeconds}s`}
              </span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#1f1b18" }}>
              {scanError
                ? `Assessment Failed: ${scanError}`
                : isCompleted
                  ? executionCategory === "AUTHORIZED_DAST"
                    ? `Authorized DAST ${telemetryData?.executionLedger?.completionStatus || "COMPLETED"} · ${allFindings.length} Dynamic Finding(s) Observed`
                    : `Evaluated ${filesScanned} / ${totalFiles} Eligible Source Files · ${allFindings.length} Findings (${pass1Count} Primary Observed + ${reEnumCount} Synthetic)`
                  : executionCategory === "AUTHORIZED_DAST"
                    ? `Executing AUTHORIZED_DAST — Crawling Target Origin & Running Non-Destructive Probes`
                    : `Executing ${executionCategory} — Acquiring Complete Eligible Source Tree & AST Graph`}
            </div>
          </div>

          {/* Execution Category Selector & Proceed Actions */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div
              style={{
                display: "inline-flex",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                padding: 2,
                gap: 2,
              }}
            >
              {[
                { id: "COMPREHENSIVE_SAST" as const, label: "Mode 2: Comprehensive" },
                { id: "DEEP_SECURITY_ASSESSMENT" as const, label: "Mode 3: Deep + Firecracker" },
                { id: "RAPID_SECURITY_SCAN" as const, label: "Mode 1: Rapid (Partial)" },
                { id: "AUTHORIZED_DAST" as const, label: "Mode 4: Authorized DAST" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setExecutionCategory(m.id)}
                  style={{
                    padding: "4px 9px",
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    background: executionCategory === m.id ? "#8b4528" : "transparent",
                    color: executionCategory === m.id ? "#fbf8f3" : "var(--muted)",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {!isCompleted && jobId && (
              <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                <button
                  type="button"
                  onClick={handlePauseResume}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "6px 11px",
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: "var(--surface)",
                    color: "#8b4528",
                    border: "1px solid #8b4528",
                    cursor: "pointer",
                  }}
                >
                  {isPaused ? <Play size={13} /> : <Pause size={13} />}
                  {isPaused ? "Resume" : "Pause"}
                </button>
                <button
                  type="button"
                  onClick={handleCancelJob}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "6px 11px",
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: "#f9e6e6",
                    color: "#9e2a2b",
                    border: "1px solid #d98282",
                    cursor: "pointer",
                  }}
                >
                  <XCircle size={13} />
                  Cancel
                </button>
              </div>
            )}

            {isCompleted && !scanError && (
              <>
                <Link
                  href="/reports"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 9,
                    fontSize: 12,
                    fontWeight: 800,
                    background: "var(--surface)",
                    color: "#8b4528",
                    border: "1px solid #8b4528",
                    textDecoration: "none",
                  }}
                >
                  <Printer size={14} />
                  Open Printable Report
                </Link>

                <button
                  type="button"
                  onClick={() => onComplete(telemetryData || undefined)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 16px",
                    borderRadius: 9,
                    fontSize: 12.5,
                    fontWeight: 800,
                    background: "#8b4528",
                    color: "#fbf8f3",
                    border: "1px solid #72361d",
                    cursor: "pointer",
                  }}
                >
                  <span>Proceed to Stage 3 Proof &amp; Validation Studio</span>
                  <ArrowRight size={14} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Master 0-100% Progress Track */}
        <div>
          <div
            style={{
              height: 11,
              borderRadius: 999,
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${Math.round(overallPct)}%`,
                background: isCompleted
                  ? "#46a36e"
                  : "linear-gradient(90deg, #8b4528 0%, #c86d44 100%)",
                transition: "width 0.25s ease",
              }}
            />
          </div>

          {/* 7-Phase Stepper Strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
              gap: 8,
              marginTop: 10,
            }}
          >
            {SEVEN_DEEP_PHASES.map((phase, idx) => {
              const prevThreshold = idx === 0 ? 0 : SEVEN_DEEP_PHASES[idx - 1].threshold;
              const ledgerForPhase = telemetryData?.executionLedger;
              const nothingAnalyzed =
                isCompleted &&
                ledgerForPhase?.completionGatePassed === false &&
                (ledgerForPhase?.filesAcquired ?? 0) === 0 &&
                !ledgerForPhase?.dastExecuted;
              const phaseSkipped = nothingAnalyzed && idx > 0;
              const phaseFailed = nothingAnalyzed && idx === 0;
              const phaseDone = !nothingAnalyzed && (overallPct >= phase.threshold || isCompleted);
              const phaseActive =
                !isCompleted && !phaseDone && overallPct >= prevThreshold && overallPct < phase.threshold;

              return (
                <div
                  key={phase.id}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 8,
                    background: phaseFailed
                      ? "rgba(226, 133, 59, 0.12)"
                      : phaseActive
                      ? "#f4e5dc"
                      : phaseDone
                        ? "rgba(70, 163, 110, 0.08)"
                        : "var(--surface)",
                    border: `1px solid ${
                      phaseFailed
                        ? "#e2853b"
                        : phaseActive
                        ? "#8b4528"
                        : phaseDone
                          ? "rgba(70, 163, 110, 0.35)"
                          : "var(--border)"
                    }`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: 10.5,
                      fontWeight: 800,
                      color: phaseFailed ? "#9a4a12" : phaseDone ? "#2d6a4f" : phaseActive ? "#8b4528" : "var(--muted)",
                    }}
                  >
                    <span>PHASE {phase.id}</span>
                    <span>
                      {phaseFailed
                        ? "✕ FAILED"
                        : phaseSkipped
                        ? "SKIPPED"
                        : phaseDone
                        ? "✓ DONE"
                        : phaseActive
                        ? "ACTIVE"
                        : "QUEUED"}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#1f1b18",
                      marginTop: 2,
                      lineHeight: 1.3,
                    }}
                  >
                    {phase.title.replace(/^\d+\.\s*/, "")}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4 Honest Execution Ledger Summary KPI Cards */}
      {telemetryData?.executionLedger?.completionGateFailures &&
        telemetryData.executionLedger.completionGateFailures.length > 0 && (
          <div
            style={{
              background: "rgba(226, 133, 59, 0.12)",
              border: "1px solid #e2853b",
              borderRadius: 12,
              padding: "12px 16px",
              fontSize: 12,
              color: "#7c3208",
            }}
          >
            <strong>Completion Gate Alerts ({telemetryData.executionLedger.completionStatus}):</strong>{" "}
            {telemetryData.executionLedger.completionGateFailures.join(" · ")}
          </div>
        )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
        }}
      >
        <div
          style={{
            background: "var(--background)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 14,
          }}
        >
          <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 700 }}>
            Source Acquisition Coverage
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#1f1b18", marginTop: 4 }}>
            {(telemetryData?.executionLedger?.filesAcquired ?? filesScanned).toLocaleString()}{" "}
            <span style={{ fontSize: 13, color: "var(--muted)" }}>
              / {(telemetryData?.executionLedger?.totalEligibleFiles ?? totalFiles).toLocaleString()} (
              {telemetryData?.executionLedger?.acquisitionCoveragePercent ?? (isCompleted ? 0 : 0)}%)
            </span>
          </div>
          <div style={{ fontSize: 11, color: "#8b4528", marginTop: 2 }}>
            Truncated: {telemetryData?.executionLedger?.filesTruncated ?? 0} &middot; Skipped:{" "}
            {telemetryData?.executionLedger?.filesSkippedDueToCapOrBudget ?? 0} &middot; Failed:{" "}
            {telemetryData?.executionLedger?.filesFailed ?? 0}
          </div>
        </div>

        <div
          style={{
            background: "var(--background)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 14,
          }}
        >
          <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 700 }}>
            Primary Observed Findings
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#9e2a2b", marginTop: 4 }}>
            {pass1Count}
          </div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
            Synthetic Templates: {reEnumCount} &middot; OSV Packages:{" "}
            {telemetryData?.osvPackagesChecked ?? 0}
          </div>
        </div>

        <div
          style={{
            background: "var(--background)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 14,
          }}
        >
          <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 700 }}>
            AST &amp; Interprocedural Telemetry
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b4528", marginTop: 4 }}>
            {(telemetryData?.executionLedger?.linesOfCodeAnalyzed ?? telemetryData?.linesScanned ?? 0).toLocaleString()}{" "}
            <span style={{ fontSize: 12, fontWeight: 700 }}>LOC</span>
          </div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
            Functions: {telemetryData?.executionLedger?.astMetrics.functionsExtracted ?? 0} &middot; Edges:{" "}
            {telemetryData?.executionLedger?.astMetrics.callEdgesResolved ?? 0} &middot; Rules:{" "}
            {telemetryData?.executionLedger?.rulesExecuted ?? 0}
          </div>
        </div>

        <div
          style={{
            background: "var(--background)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 14,
          }}
        >
          <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 700 }}>
            Runtime &amp; DAST Assessment Gate
          </div>
          <div style={{ fontSize: 20, fontWeight: 900, color: telemetryData?.executionLedger?.completionGatePassed ? "#2d6a4f" : "#9a4a12", marginTop: 6 }}>
            {telemetryData?.executionLedger?.completionStatus || (isCompleted ? "COMPLETED" : "RUNNING")}
          </div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
            DAST: {telemetryData?.executionLedger?.dastStatus ?? "NOT_RUN"} &middot; Runtime Jobs:{" "}
            {telemetryData?.executionLedger?.runtimeJobsExecuted ?? 0}
          </div>
        </div>
      </div>

      {/* Resumable Checkpoint Progress, Multi-Engine Correlation & Capability Matrix */}
      <div
        style={{
          background: "var(--background)",
          border: "1px solid var(--border)",
          borderRadius: 12,
          padding: "12px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 800, color: "#1f1b18" }}>
            <ShieldCheck size={15} color="#2d6a4f" />
            <span>
              Resumable Acquisition &amp; Multi-Engine Correlation
              {jobId ? ` · Job ${jobId}` : ""} ({persistenceMode})
            </span>
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#8b4528" }}>
            Capability Matrix {capabilityMatrix.version}: {capabilityMatrix.supportedCount} Supported ·{" "}
            {capabilityMatrix.partiallySupportedCount} Partial · {capabilityMatrix.benchmarkVerifiedCount}/
            {capabilityMatrix.totalCategories} Benchmark-Verified
          </span>
        </div>

        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 11.5, color: "var(--muted)" }}>
          <span>
            <strong style={{ color: "#1f1b18" }}>Batch #{jobProgress?.currentBatchNumber ?? 1}:</strong>{" "}
            {jobProgress?.phase ?? (isCompleted ? "COMPLETED" : "INITIALIZING")}
          </span>
          <span>
            Discovered: <strong>{jobProgress?.filesDiscovered ?? telemetryData?.executionLedger?.totalFilesDiscovered ?? totalFiles}</strong>
          </span>
          <span>
            Eligible: <strong>{jobProgress?.filesEligible ?? telemetryData?.executionLedger?.totalEligibleFiles ?? totalFiles}</strong>
          </span>
          <span>
            Acquired: <strong>{jobProgress?.filesAcquired ?? telemetryData?.executionLedger?.filesAcquired ?? filesScanned}</strong>
          </span>
          <span>
            Pending: <strong>{jobProgress?.filesPending ?? 0}</strong>
          </span>
          <span>
            Excluded: <strong>{jobProgress?.filesExcluded ?? telemetryData?.executionLedger?.excludedFiles ?? 0}</strong>
          </span>
          {telemetryData?.multiEngineCorrelation && (
            <span>
              Raw Hits: <strong>{telemetryData.multiEngineCorrelation.rawEngineHits}</strong> &rarr; Deduplicated:{" "}
              <strong>{telemetryData.multiEngineCorrelation.deduplicatedTotal}</strong> (Corroborated:{" "}
              <strong>{telemetryData.multiEngineCorrelation.corroboratedMultiEngineCount}</strong>)
            </span>
          )}
          {telemetryData?.suppressionsSummary && (
            <span>
              Context Suppressions: <strong>{telemetryData.suppressionsSummary.totalSuppressed}</strong>
            </span>
          )}
        </div>

        {telemetryData?.multiEngineCorrelation?.enginesExecuted &&
          telemetryData.multiEngineCorrelation.enginesExecuted.length > 0 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {telemetryData.multiEngineCorrelation.enginesExecuted.map((eng, i) => (
                <span
                  key={`${eng.engine}-${i}`}
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 6,
                    border: "1px solid var(--border)",
                    background:
                      eng.status === "EXECUTED"
                        ? "rgba(45, 106, 79, 0.1)"
                        : eng.status === "TOOLCHAIN_UNAVAILABLE"
                        ? "rgba(226, 133, 59, 0.12)"
                        : "var(--surface)",
                    color:
                      eng.status === "EXECUTED"
                        ? "#2d6a4f"
                        : eng.status === "TOOLCHAIN_UNAVAILABLE"
                        ? "#9a4a12"
                        : "var(--muted)",
                  }}
                >
                  {eng.engine}: {eng.status} ({eng.findingsCount})
                </span>
              ))}
            </div>
          )}
      </div>

      {/* Two-Column Engine Progress + Live 7-Phase Terminal Stream */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))",
          gap: 20,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {activeEngines.map((engineName) => {
            const cfg = ENGINE_DETAILS_MAP[engineName] || {
              color: "#8b4528",
              label: "Running AST, interprocedural taint & correlation analysis...",
            };
            const ledgerForEngine = telemetryData?.executionLedger;
            const engineNotRun =
              isCompleted &&
              ledgerForEngine?.completionGatePassed === false &&
              (ledgerForEngine?.filesAcquired ?? 0) === 0;
            const enginePct = engineNotRun ? 0 : isCompleted ? 100 : Math.max(0, Math.min(99, Math.round(overallPct)));
            const isEngineDone = isCompleted && !engineNotRun;

            return (
              <div
                key={engineName}
                style={{
                  background: "var(--background)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: "11px 14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    {isEngineDone ? (
                      <CheckCircle2 size={15} color="#46a36e" />
                    ) : (
                      <Circle size={15} color={cfg.color} />
                    )}
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: "#1f1b18" }}>
                      {engineName}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        color: isEngineDone ? "#2d6a4f" : "var(--muted)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {engineNotRun
                        ? "NOT RUN — 0 source files acquired"
                        : isEngineDone
                        ? `Completed · ${ledgerForEngine?.filesAnalyzed ?? filesScanned} file(s) analyzed`
                        : cfg.label}
                    </span>
                  </div>
                  <span style={{ fontSize: 11.5, fontFamily: "monospace", color: cfg.color }}>
                    {enginePct}%
                  </span>
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    background: "var(--surface-2)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${enginePct}%`,
                      background: isEngineDone ? "#46a36e" : cfg.color,
                      transition: "width 0.2s ease",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Live 7-Phase Telemetry Stream */}
        <div
          className="terminal"
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: 340,
            maxHeight: 420,
            overflow: "hidden",
          }}
        >
          <div className="terminal-header">
            <div className="terminal-dot" style={{ background: "#e5484d" }} />
            <div className="terminal-dot" style={{ background: "#d6a847" }} />
            <div className="terminal-dot" style={{ background: "#46a36e" }} />
            <span style={{ marginLeft: 8, fontSize: 11.5, color: "var(--muted)" }}>
              xtrike-deep-enum-stream &mdash; GitHub GHSA &middot; SearchSploit &middot; Google OSV &middot; PTES Re-Pentest
            </span>
          </div>
          <div
            ref={logRef}
            style={{
              padding: 14,
              flex: 1,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {logs.filter(Boolean).map((log, i) => (
              <div
                key={i}
                style={{
                  fontSize: 11.5,
                  wordBreak: "break-word",
                  overflowWrap: "anywhere",
                  color:
                    log.includes("[STAGE") || log.includes("[DB-CORRELATE]")
                      ? "#8b4528"
                      : log.includes("[DONE]") || log.includes("[GIT-LOCK]")
                        ? "#2d6a4f"
                        : "var(--foreground-muted)",
                  fontWeight: log.includes("[STAGE") ? 700 : 400,
                }}
              >
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* =====================================================================
       * LIVE ENUMERATED FINDINGS & 4-DB EXPLOITABILITY + RE-PENETRATION MATRIX
       * ===================================================================== */}
      {visibleFindings.length > 0 && (
        <div
          style={{
            background: "var(--background)",
            border: "1px solid var(--border)",
            borderRadius: 14,
            padding: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div>
              <div className="desk-kicker">
                LIVE MULTI-PASS ENUMERATION &middot; 4-DATABASE EXPLOITABILITY &amp; RE-PENETRATION LEDGER
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: "#1f1b18", marginTop: 2 }}>
                Enumerated Findings Compared Against GitHub GHSA, SearchSploit, Google OSV &amp; PTES Re-Penetration ({visibleFindings.length} Discovered)
              </h3>
            </div>

            {isCompleted && (
              <button
                type="button"
                onClick={() => onComplete(telemetryData || undefined)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 16px",
                  borderRadius: 8,
                  background: "#8b4528",
                  color: "#fbf8f3",
                  border: "none",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <span>Inspect Full 6-Stage Proof &amp; Post-Exploitation Contracts</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 10 }}>
            <table
              style={{
                width: "100%",
                minWidth: 1020,
                tableLayout: "fixed",
                borderCollapse: "collapse",
                fontSize: 11.5,
                textAlign: "left",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "var(--surface)",
                    borderBottom: "1px solid var(--border)",
                    color: "var(--muted)",
                  }}
                >
                  <th style={{ padding: "10px 12px", width: "27%" }}>Finding &amp; Enumeration Pass</th>
                  <th style={{ padding: "10px 12px", width: "22%" }}>GitHub GHSA &middot; SearchSploit &middot; Google OSV</th>
                  <th style={{ padding: "10px 12px", width: "21%" }}>Initial Pentest &rarr; Re-Enumeration</th>
                  <th style={{ padding: "10px 12px", width: "20%" }}>Chained Re-Pentest &amp; Post-Exploitation</th>
                  <th style={{ padding: "10px 12px", width: "10%", textAlign: "right" }}>Dossier</th>
                </tr>
              </thead>
              <tbody>
                {visibleFindings.map((f) => {
                  const d = f.deepExploitability;
                  const isReEnum = f.id.startsWith("RE-ENUM-");
                  return (
                    <tr key={f.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td
                        style={{
                          padding: "11px 12px",
                          verticalAlign: "top",
                          overflow: "hidden",
                          wordBreak: "break-word",
                          overflowWrap: "anywhere",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span
                            style={{
                              padding: "1px 6px",
                              borderRadius: 4,
                              fontSize: 10,
                              fontWeight: 800,
                              background: isReEnum ? "#f4e5dc" : "rgba(70, 163, 110, 0.14)",
                              color: isReEnum ? "#8b4528" : "#2d6a4f",
                            }}
                          >
                            {isReEnum ? "PASS 2/3 RE-ENUM" : "PASS 1 PRIMARY"}
                          </span>
                          <span style={{ fontWeight: 800, color: "#1f1b18" }}>
                            {f.id} ({f.cwe})
                          </span>
                        </div>
                        <div
                          style={{
                            fontWeight: 700,
                            color: "#1f1b18",
                            marginTop: 4,
                            lineHeight: 1.35,
                            wordBreak: "break-word",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {f.title}
                        </div>
                        <div
                          style={{
                            fontFamily: "monospace",
                            fontSize: 10.5,
                            color: "#8b4528",
                            background: "var(--surface)",
                            border: "1px solid var(--border)",
                            borderRadius: 6,
                            padding: "3px 7px",
                            marginTop: 5,
                            lineHeight: 1.35,
                            wordBreak: "break-all",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {f.file}:{f.line}
                        </div>
                      </td>

                      <td
                        style={{
                          padding: "11px 12px",
                          verticalAlign: "top",
                          overflow: "hidden",
                          wordBreak: "break-word",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {d ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: 4, lineHeight: 1.4 }}>
                            <div>
                              <strong style={{ color: "#1f1b18" }}>GitHub:</strong>{" "}
                              <span style={{ fontFamily: "monospace", color: "#8b4528" }}>
                                {d.databaseCorrelations.githubGhsa.advisoryId}
                              </span>{" "}
                              <span style={{ color: "var(--muted)", fontSize: 10.5 }}>
                                ({d.databaseCorrelations.githubGhsa.ghRepoMatches} repos)
                              </span>
                            </div>
                            <div>
                              <strong style={{ color: "#1f1b18" }}>SearchSploit:</strong>{" "}
                              <span style={{ fontFamily: "monospace", color: "#9e2a2b" }}>
                                {d.databaseCorrelations.searchsploit.edbId}
                              </span>{" "}
                              <span style={{ color: "var(--muted)", fontSize: 10.5 }}>
                                [{d.databaseCorrelations.searchsploit.exploitRank}]
                              </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                              <span>
                                <strong style={{ color: "#1f1b18" }}>Google OSV:</strong>{" "}
                                <span style={{ fontFamily: "monospace" }}>
                                  {d.databaseCorrelations.googleIntel.osvId}
                                </span>
                              </span>
                              {d.databaseCorrelations.googleIntel.cisaKevListed && (
                                <span
                                  style={{
                                    padding: "1px 5px",
                                    borderRadius: 4,
                                    background: "#f9e6e6",
                                    color: "#9e2a2b",
                                    fontSize: 9.5,
                                    fontWeight: 800,
                                  }}
                                >
                                  CISA KEV
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span>Correlating...</span>
                        )}
                      </td>

                      <td
                        style={{
                          padding: "11px 12px",
                          verticalAlign: "top",
                          overflow: "hidden",
                          wordBreak: "break-word",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {d ? (
                          <div>
                            <div style={{ fontWeight: 800, color: "#9e2a2b", fontSize: 10.5 }}>
                              {d.penetrationTestLifecycle.initialPentest.resultStatus}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4, lineHeight: 1.4 }}>
                              Unlocked{" "}
                              <strong style={{ color: "#1f1b18" }}>
                                {d.penetrationTestLifecycle.reEnumeration.secondarySinksFound} secondary sinks
                              </strong>
                              :{" "}
                              {d.penetrationTestLifecycle.reEnumeration.newlyDiscoveredSurface[0]?.slice(0, 60)}...
                            </div>
                          </div>
                        ) : (
                          <span>Probing...</span>
                        )}
                      </td>

                      <td
                        style={{
                          padding: "11px 12px",
                          verticalAlign: "top",
                          overflow: "hidden",
                          wordBreak: "break-word",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {d ? (
                          <div>
                            <div style={{ fontWeight: 800, color: "#1f1b18", lineHeight: 1.35 }}>
                              Chained CVSS {d.penetrationTestLifecycle.rePenetrationTest.chainedCvss} &middot; Blast Radius{" "}
                              <span style={{ color: "#9e2a2b" }}>
                                {d.penetrationTestLifecycle.postExploitation.blastRadiusScore}/100
                              </span>
                            </div>
                            <div style={{ fontSize: 10.5, color: "#2d6a4f", fontWeight: 700, marginTop: 4, lineHeight: 1.35 }}>
                              Attained: {d.penetrationTestLifecycle.postExploitation.privilegeAttained}
                            </div>
                          </div>
                        ) : (
                          <span>Modeling...</span>
                        )}
                      </td>

                      <td style={{ padding: "11px 12px", verticalAlign: "top", textAlign: "right" }}>
                        <Link
                          href={`/finding/${f.id}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            padding: "6px 10px",
                            borderRadius: 6,
                            background: "#f4e5dc",
                            color: "#8b4528",
                            border: "1px solid #8b4528",
                            fontSize: 11,
                            fontWeight: 800,
                            textDecoration: "none",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Deep Dossier &rarr;
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
