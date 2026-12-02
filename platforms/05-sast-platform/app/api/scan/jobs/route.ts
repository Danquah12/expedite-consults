import { NextRequest, NextResponse } from "next/server";
import {
  cancelScanJob,
  createAndStartScanJob,
  executeScanJob,
  getScanJob,
  listScanJobs,
  pauseScanJob,
  resumeScanJob,
  stepScanJob,
} from "@/lib/scan-job-store";
import {
  normalizeExecutionCategory,
  validateScanRepoUrl,
  type ScanAssessmentRequest,
} from "@/lib/scan-orchestrator";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get("jobId");
  const includeResult = req.nextUrl.searchParams.get("includeResult") === "true";

  if (jobId) {
    const job = await getScanJob(jobId);
    if (!job) {
      return NextResponse.json({ error: `Scan job '${jobId}' not found.` }, { status: 404 });
    }
    if (!includeResult) {
      const { fullResult: _omit, ...summaryJob } = job;
      return NextResponse.json(summaryJob);
    }
    return NextResponse.json(job);
  }

  return NextResponse.json({
    persistence: {
      postgres: Boolean((process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim()),
      blob: Boolean((process.env.BLOB_READ_WRITE_TOKEN || "").trim()),
      vercelQueuesTopic: "xtrike-scans",
    },
    jobs: await listScanJobs(30),
  });
}

export async function POST(req: NextRequest) {
  try {
    const raw = (await req.json()) as Record<string, unknown>;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }

    // Support direct checkpointed batch stepping via POST { action: "step", jobId }
    if (typeof raw.action === "string" && raw.jobId) {
      const targetJobId = String(raw.jobId);
      if (raw.action === "step") {
        const batchLimit = typeof raw.batchLimit === "number" ? raw.batchLimit : undefined;
        const stepped = await stepScanJob(targetJobId, batchLimit);
        const includeFull = raw.includeResult === true;
        if (!includeFull && stepped.fullResult) {
          const { fullResult: _omit, ...summaryJob } = stepped;
          return NextResponse.json(summaryJob);
        }
        return NextResponse.json(stepped);
      }
      if (raw.action === "pause") {
        const paused = await pauseScanJob(targetJobId);
        if (!paused) return NextResponse.json({ error: "Job not found." }, { status: 404 });
        const { fullResult: _omit, ...summaryJob } = paused;
        return NextResponse.json(summaryJob);
      }
      if (raw.action === "resume") {
        const resumed = await resumeScanJob(targetJobId);
        if (!resumed) return NextResponse.json({ error: "Job not found." }, { status: 404 });
        const { fullResult: _omit, ...summaryJob } = resumed;
        return NextResponse.json(summaryJob);
      }
      if (raw.action === "cancel") {
        const cancelled = await cancelScanJob(targetJobId);
        if (!cancelled) return NextResponse.json({ error: "Job not found." }, { status: 404 });
        const { fullResult: _omit, ...summaryJob } = cancelled;
        return NextResponse.json(summaryJob);
      }
    }

    const body = raw as unknown as ScanAssessmentRequest & {
      awaitCompletion?: boolean;
      stepImmediately?: boolean;
    };
    const rawAttached = Array.isArray(body.attachedFiles)
      ? body.attachedFiles
      : Array.isArray(body.files)
      ? body.files
      : [];

    const urlError = validateScanRepoUrl(
      typeof body.repoUrl === "string" ? body.repoUrl : "",
      rawAttached.length > 0,
      typeof body.localRootDir === "string" && body.localRootDir.trim().length > 0
    );
    if (urlError) {
      return NextResponse.json({ error: urlError }, { status: 400 });
    }

    const executionCategory = normalizeExecutionCategory({
      executionCategory: body.executionCategory,
      depthMode: body.depthMode,
    });

    const sanitizedBody: ScanAssessmentRequest = {
      ...body,
      executionCategory,
      allowSyntheticSeedFallback:
        executionCategory === "SYNTHETIC_BENCHMARK"
          ? Boolean(body.allowSyntheticSeedFallback)
          : false,
    };

    const job = await createAndStartScanJob(sanitizedBody, Boolean(body.awaitCompletion));
    const finalJob =
      !body.awaitCompletion && body.stepImmediately
        ? await stepScanJob(job.jobId, typeof body.batchLimit === "number" ? body.batchLimit : undefined)
        : job;

    if (raw.includeResult === true || body.awaitCompletion) {
      return NextResponse.json(finalJob, { status: body.awaitCompletion ? 200 : 202 });
    }
    const { fullResult: _omit, ...summaryJob } = finalJob;
    return NextResponse.json(summaryJob, { status: body.awaitCompletion ? 200 : 202 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to enqueue scan job." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { jobId?: string; action?: string; batchLimit?: number; includeResult?: boolean };
    if (!body?.jobId) {
      return NextResponse.json({ error: "jobId is required." }, { status: 400 });
    }
    if (body.action === "cancel") {
      const updated = await cancelScanJob(body.jobId);
      if (!updated) return NextResponse.json({ error: "Job not found." }, { status: 404 });
      const { fullResult: _omit, ...summaryJob } = updated;
      return NextResponse.json(summaryJob);
    }
    if (body.action === "pause") {
      const updated = await pauseScanJob(body.jobId);
      if (!updated) return NextResponse.json({ error: "Job not found." }, { status: 404 });
      const { fullResult: _omit, ...summaryJob } = updated;
      return NextResponse.json(summaryJob);
    }
    if (body.action === "resume") {
      const updated = await resumeScanJob(body.jobId);
      if (!updated) return NextResponse.json({ error: "Job not found." }, { status: 404 });
      const { fullResult: _omit, ...summaryJob } = updated;
      return NextResponse.json(summaryJob);
    }
    if (body.action === "step") {
      const updated = await stepScanJob(body.jobId, body.batchLimit);
      if (body.includeResult) return NextResponse.json(updated);
      const { fullResult: _omit, ...summaryJob } = updated;
      return NextResponse.json(summaryJob);
    }
    if (body.action === "retry") {
      const updated = await executeScanJob(body.jobId);
      if (body.includeResult) return NextResponse.json(updated);
      const { fullResult: _omit, ...summaryJob } = updated;
      return NextResponse.json(summaryJob);
    }
    return NextResponse.json(
      { error: "Unsupported action; use 'step', 'pause', 'resume', 'cancel', or 'retry'." },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update scan job." },
      { status: 500 }
    );
  }
}
