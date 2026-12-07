import { NextRequest, NextResponse } from "next/server";
import { SAST_400_PLUGINS, SAST_400_CATEGORIES } from "@/lib/sast-400-plugins";
import { detectAvailableWorkerToolchains } from "@/lib/server-worker-runner";
import { createAndStartScanJob } from "@/lib/scan-job-store";
import { getCapabilityMatrixSummary } from "@/lib/capability-matrix";
import { evaluateScanIntegrity, buildScanContract } from "@/lib/scan-integrity-gate";
import { validateDastTargetUrl } from "@/lib/authorized-dast-engine";
import {
  normalizeExecutionCategory,
  runScanAssessmentPipeline,
  validateScanRepoUrl,
  type ScanAssessmentRequest,
} from "@/lib/scan-orchestrator";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    engine:
      "XTRIKE Enterprise SAST Engine (TypeScript Compiler AST + DeepFlow + Semgrep + Gitleaks + OSV + Syft/Grype/Trivy + Checkov)",
    executionCategory: "API_HEALTH_CHECK",
    totalPlugins: SAST_400_PLUGINS.length,
    supportedLanguages: [
      "Java",
      "Python",
      "Node.js",
      "TypeScript",
      "Go",
      "C#",
      "PHP",
      "Ruby",
      "Rust",
      "Kotlin",
      "Swift",
    ],
    categories: SAST_400_CATEGORIES,
    scanModes: [
      {
        mode: "RAPID_SECURITY_SCAN",
        label: "Mode 1 — Rapid Security Assessment",
        description:
          "Prioritized source sampling, HTTP headers, basic TLS, preliminary secret & dependency inspection. Explicitly labeled PARTIAL.",
        illustrativeDuration: "15 seconds – 2 minutes",
        partialAssessment: true,
      },
      {
        mode: "COMPREHENSIVE_SAST",
        label: "Mode 2 — Comprehensive Security Assessment",
        description:
          "Complete eligible source acquisition (zero 24-file/45KB truncation), compiler AST & 9-language interprocedural taint analysis, full OSV/Syft/Grype/Trivy SCA, IaC & secret validation.",
        illustrativeDuration: "5 – 60 minutes (chunked checkpoints for multi-thousand-file repos)",
        partialAssessment: false,
      },
      {
        mode: "DEEP_SECURITY_ASSESSMENT",
        label: "Mode 3 — Deep Security Assurance",
        description:
          "Full comprehensive SAST + Firecracker microVM multi-engine execution (Semgrep, Tree-sitter, Gitleaks, Syft, Grype, Trivy, Checkov) + isolated runtime validation & cross-engine correlation.",
        illustrativeDuration: "30 minutes – multi-hour deep validation",
        partialAssessment: false,
      },
      {
        mode: "AUTHORIZED_DAST",
        label: "Mode 4 — Authorized DAST",
        description:
          "Explicitly authorized, SSRF-validated HTTP crawler, form/API discovery, security header/CORS/cookie/exposure checks, bounded non-destructive active probes (XSS/open-redirect/TRACE), and optional same-origin authenticated session headers.",
        illustrativeDuration: "10 seconds – 3 minutes",
        partialAssessment: false,
      },
    ],
    firecrackerSnapshotConfigured: Boolean(process.env.XTRIKE_SCANNER_SNAPSHOT_ID),
    blobStorageConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    postgresConfigured: Boolean(
      process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL
    ),
    vercelQueuesEnabled: true,
    daemonWorkerConfigured: true,
    capabilityMatrix: getCapabilityMatrixSummary(),
    executionCategorySeparation: {
      softwareVerificationCategories: [
        "API_HEALTH_CHECK",
        "UNIT_TEST",
        "REGRESSION_TEST",
        "SYNTHETIC_BENCHMARK",
        "INDEPENDENT_GROUND_TRUTH_BENCHMARK",
      ],
      securityAssessmentCategories: [
        "RAPID_SECURITY_SCAN",
        "COMPREHENSIVE_SAST",
        "AUTHORIZED_DAST",
        "ISOLATED_RUNTIME_VALIDATION",
        "DEEP_SECURITY_ASSESSMENT",
      ],
    },
    toolchains: detectAvailableWorkerToolchains(),
  });
}

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      const parsedBody = await req.json();
      if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
        return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
      }
      body = parsedBody as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Malformed JSON request body." }, { status: 400 });
    }

    const rawAttached = Array.isArray(body.attachedFiles)
      ? body.attachedFiles
      : Array.isArray(body.files)
      ? body.files
      : [];
    const rawRepoUrl = typeof body.repoUrl === "string" ? body.repoUrl.trim() : "";
    const urlError = validateScanRepoUrl(
      rawRepoUrl,
      rawAttached.length > 0,
      typeof body.localRootDir === "string" && body.localRootDir.trim().length > 0
    );
    if (urlError) {
      return NextResponse.json({ error: urlError }, { status: 400 });
    }

    const rawDastUrl = typeof body.dastTargetUrl === "string" ? body.dastTargetUrl.trim() : "";
    if (rawDastUrl) {
      const dastCheck = validateDastTargetUrl(
        rawDastUrl,
        Array.isArray(body.dastAllowedHosts)
          ? (body.dastAllowedHosts.filter((h): h is string => typeof h === "string") as string[])
          : undefined
      );
      if (!dastCheck.ok) {
        return NextResponse.json(
          { error: dastCheck.reason || "Blocked unsafe dastTargetUrl." },
          { status: 400 }
        );
      }
    }

    const requestPayload = body as unknown as ScanAssessmentRequest & { async?: boolean };
    const effectiveCategory = normalizeExecutionCategory({
      executionCategory: requestPayload.executionCategory,
      depthMode: requestPayload.depthMode,
    });

    const effectiveRequest: ScanAssessmentRequest & { async?: boolean } = {
      ...requestPayload,
      executionCategory: effectiveCategory,
      // Never substitute benchmark seed repos on live security assessments
      allowSyntheticSeedFallback:
        effectiveCategory === "SYNTHETIC_BENCHMARK"
          ? Boolean(requestPayload.allowSyntheticSeedFallback)
          : false,
      maxWallClockMs:
        requestPayload.maxWallClockMs ??
        (effectiveCategory === "RAPID_SECURITY_SCAN"
          ? 25000
          : process.env.VERCEL && requestPayload.async !== true
          ? 230000
          : undefined),
    };

    if (effectiveRequest.async === true) {
      const job = await createAndStartScanJob(effectiveRequest, false);
      const { fullResult: _omit, ...summaryJob } = job;
      return NextResponse.json(summaryJob, { status: 202 });
    }

    const result = await runScanAssessmentPipeline(effectiveRequest);
    const statusCode = result.completionStatus === "NOT_AUTHORIZED" ? 403 : 200;
    // Fail-closed integrity gate (XT-631): bind findings to verified acquired source and expose the verdict,
    // quarantine list and canonical scan contract to every API consumer (TrePath, Noctis, scripts).
    const integrity = evaluateScanIntegrity({
      repoUrl: result.repoUrl,
      scanMode: "github-live",
      sastFindings: result.findings,
      executionLedger: result.executionLedger,
      completionStatus: result.completionStatus,
    });
    const { acceptedFindings, ...integritySummary } = integrity;
    return NextResponse.json(
      {
        ...result,
        scanIntegrity: {
          ...integritySummary,
          acceptedFindingIds: acceptedFindings.map((f) => f.id),
          contract: buildScanContract(integrity),
        },
        capabilityMatrix: getCapabilityMatrixSummary(),
      },
      { status: statusCode }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to execute multi-engine SAST scan" },
      { status: 500 }
    );
  }
}
