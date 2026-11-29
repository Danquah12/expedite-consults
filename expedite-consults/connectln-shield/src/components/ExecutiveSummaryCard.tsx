import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { AssessmentFinding, SeverityLevel } from "@/lib/types";

interface ExecutiveSummaryCardProps {
  findings: AssessmentFinding[];
  statusLabel: string;
  nextStep: string;
  caption?: string;
  score?: number;
  organizationName?: string;
}

const SEVERITY_BADGE: Record<SeverityLevel, string> = {
  Critical:
    "bg-rose-500/15 text-rose-300 border border-rose-500/30",
  High:
    "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  Medium:
    "bg-yellow-500/15 text-yellow-300 border border-yellow-500/30",
  Pass:
    "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
};

function getStatusPillStyle(statusLabel: string): string {
  const lower = statusLabel.toLowerCase();
  if (lower.includes("critical")) {
    return "bg-rose-500/15 text-rose-300 border border-rose-500/35";
  }
  if (lower.includes("strong")) {
    return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35";
  }
  if (lower.includes("moderate")) {
    return "bg-yellow-500/15 text-yellow-300 border border-yellow-500/35";
  }
  return "bg-amber-500/15 text-amber-300 border border-amber-500/35";
}

function FindingIcon({ severity }: { severity: SeverityLevel }) {
  if (severity === "Critical") {
    return <XCircle className="h-4 w-4 shrink-0 text-rose-400" />;
  }
  if (severity === "High") {
    return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />;
  }
  if (severity === "Medium") {
    return <AlertTriangle className="h-4 w-4 shrink-0 text-yellow-400" />;
  }
  return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />;
}

export function ExecutiveSummaryCard({
  findings,
  statusLabel,
  nextStep,
  caption = "Illustrative example of the findings summary in our reports.",
  score,
  organizationName,
}: ExecutiveSummaryCardProps) {
  return (
    <div className="rounded-2xl border border-white/12 bg-[#0B172A]/90 p-5 sm:p-6 shadow-[0_24px_70px_-15px_rgba(2,8,23,0.85)] backdrop-blur-md">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
            SECURITY ASSESSMENT
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Executive summary
          </h2>
          {organizationName ? (
            <p className="mt-0.5 text-xs text-slate-400">
              Scope: <span className="text-slate-200 font-medium">{organizationName}</span>
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {typeof score === "number" ? (
            <span className="inline-flex items-center rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2.5 py-1 font-mono text-xs font-semibold text-[#38BDF8]">
              {score}/100
            </span>
          ) : null}
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getStatusPillStyle(
              statusLabel
            )}`}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Findings rows */}
      <div className="mt-4 space-y-2.5">
        {findings.map((finding) => (
          <div
            key={finding.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#0E1E36]/80 px-3.5 py-2.5 transition-colors hover:border-white/15"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <FindingIcon severity={finding.severity} />
              <span className="text-sm font-medium text-slate-100 truncate sm:whitespace-normal">
                {finding.label}
              </span>
            </div>
            <span
              className={`shrink-0 rounded-md px-2.5 py-0.5 font-mono text-[11px] font-semibold ${SEVERITY_BADGE[finding.severity]}`}
            >
              {finding.severity}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom cyan-bordered callout */}
      <div className="mt-4 rounded-r-xl border-l-2 border-[#38BDF8] bg-[#0F253E]/85 px-4 py-3 text-sm leading-relaxed text-slate-200">
        {nextStep}
      </div>

      {caption ? (
        <p className="mt-3 text-xs text-slate-400">{caption}</p>
      ) : null}
    </div>
  );
}
