import assert from "node:assert";

const BASE = process.env.XTRIKE_BASE_URL || "https://05-sast-platform.vercel.app";

async function jsonReq<T = any>(path: string, init?: RequestInit): Promise<{ status: number; data: T }> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text.slice(0, 400) };
  }
  return { status: res.status, data };
}

async function main() {
  console.log(`=== XTRIKE Durable Postgres + Blob + Queue Check (${BASE}) ===`);

  const health = await jsonReq("/api/scan");
  assert.strictEqual(health.status, 200, `GET /api/scan returned ${health.status}`);
  console.log("1. /api/scan flags:", {
    postgresConfigured: health.data.postgresConfigured,
    blobStorageConfigured: health.data.blobStorageConfigured,
    firecrackerSnapshotConfigured: health.data.firecrackerSnapshotConfigured,
    vercelQueuesEnabled: health.data.vercelQueuesEnabled,
    daemonWorkerConfigured: health.data.daemonWorkerConfigured,
  });

  const jobsList = await jsonReq("/api/scan/jobs");
  assert.strictEqual(jobsList.status, 200, `GET /api/scan/jobs returned ${jobsList.status}`);
  console.log("2. /api/scan/jobs persistence:", jobsList.data.persistence, "existingJobs:", (jobsList.data.jobs || []).length);

  // Enqueue multi-batch job for OWASP/juice-shop to test Postgres + Blob + Vercel Queue / Resumable Checkpoints
  const enqueueRes = await jsonReq("/api/scan/jobs", {
    method: "POST",
    body: JSON.stringify({
      repoUrl: "https://github.com/juice-shop/juice-shop",
      branch: "master",
      language: "TypeScript",
      executionCategory: "COMPREHENSIVE_SAST",
      batchLimit: 300,
      stepImmediately: false,
      includeFullManifest: false,
    }),
  });
  assert(
    enqueueRes.status === 202 || enqueueRes.status === 200,
    `Enqueue failed: HTTP ${enqueueRes.status} ${JSON.stringify(enqueueRes.data)}`
  );
  const jobId = enqueueRes.data.jobId;
  console.log("3. Enqueued job:", {
    jobId,
    status: enqueueRes.data.status,
    persistenceMode: enqueueRes.data.persistenceMode,
    queueMessageId: enqueueRes.data.queueMessageId,
  });

  // Poll briefly (up to 35s) to observe Vercel Queue automatic consumption
  let current = enqueueRes.data;
  for (let i = 0; i < 7; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const poll = await jsonReq(`/api/scan/jobs?jobId=${encodeURIComponent(jobId)}`);
    if (poll.status === 200) {
      current = poll.data;
      console.log(`   poll[${i + 1}] status=${current.status} batch=${current.progress?.currentBatchNumber} acq=${current.progress?.filesAcquired}/${current.progress?.filesEligible} pending=${current.progress?.filesPending} phase=${current.progress?.phase}`);
      if (
        current.status === "COMPLETED" ||
        current.status === "FAILED" ||
        current.status === "NO_ELIGIBLE_SOURCE_FILES" ||
        current.status === "NOT_AUTHORIZED"
      ) {
        break;
      }
    }
  }

  // If still QUEUED or incomplete (e.g., if queue hasn't finished all batches yet), step explicitly through checkpoints until COMPLETED
  let guard = 0;
  while (
    current.status !== "COMPLETED" &&
    current.status !== "FAILED" &&
    current.status !== "PARTIAL_ASSESSMENT" &&
    guard < 8
  ) {
    guard++;
    const stepRes = await jsonReq("/api/scan/jobs", {
      method: "PATCH",
      body: JSON.stringify({
        jobId,
        action: "step",
        batchLimit: 350,
      }),
    });
    assert.strictEqual(stepRes.status, 200, `Step HTTP ${stepRes.status}: ${JSON.stringify(stepRes.data)}`);
    current = stepRes.data;
    console.log(
      `   step[${guard}] status=${current.status} batch=${current.progress?.currentBatchNumber} acq=${current.progress?.filesAcquired}/${current.progress?.filesEligible} findings=${current.resultSummary?.totalFindings} blobUrl=${Boolean(current.blobUrl)}`
    );
    if ((current.progress?.filesPending ?? 0) === 0 && current.status === "COMPLETED") {
      break;
    }
  }

  console.log("4. Final Durable Job State:", {
    jobId: current.jobId,
    status: current.status,
    persistenceMode: current.persistenceMode,
    blobUrl: current.blobUrl || null,
    queueMessageId: current.queueMessageId || null,
    batches: current.progress?.currentBatchNumber,
    filesAcquired: current.progress?.filesAcquired,
    filesEligible: current.progress?.filesEligible,
    totalFindings: current.resultSummary?.totalFindings,
    osvVulns: current.resultSummary?.osvVulnerabilitiesFound,
    completionGatePassed: current.executionLedger?.completionGatePassed,
    completionStatus: current.executionLedger?.completionStatus,
  });

  // Verify job is persisted in GET /api/scan/jobs listing
  const finalList = await jsonReq("/api/scan/jobs");
  const foundInList = (finalList.data.jobs || []).some((j: any) => j.jobId === jobId);
  assert(foundInList, `Job ${jobId} not found in Postgres-backed GET /api/scan/jobs listing!`);
  assert.strictEqual(current.status, "COMPLETED", `Expected COMPLETED for juice-shop multi-batch job, got ${current.status}`);
  assert(
    (current.progress?.filesAcquired || 0) >= 800 &&
      current.progress?.filesAcquired === current.progress?.filesEligible,
    `Expected cumulative filesAcquired == filesEligible (>= 800), got ${current.progress?.filesAcquired}/${current.progress?.filesEligible}`
  );
  assert.strictEqual(current.executionLedger?.completionGatePassed, true, "Expected completionGatePassed === true");
  assert(Boolean(current.blobUrl), "Expected private Vercel Blob URL on completed job");
  console.log("DURABLE POSTGRES + BLOB + CHECKPOINTED MULTI-BATCH JOB VERIFICATION PASSED!");
}

main().catch((err) => {
  console.error("DURABLE QUEUE CHECK FAILED:", err);
  process.exit(1);
});
