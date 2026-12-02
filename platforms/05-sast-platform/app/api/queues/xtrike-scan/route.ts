import { handleCallback } from "@vercel/queue";
import {
  getScanJob,
  publishScanJobStepToQueue,
  stepScanJob,
} from "@/lib/scan-job-store";
import { recordQueueEventInPostgres } from "@/lib/postgres-store";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const callbackHandler = handleCallback(
  async (
    message: { jobId?: string; batchLimit?: number },
    metadata: { messageId: string; deliveryCount: number }
  ) => {
    const jobId = String(message?.jobId || "").trim();
    if (!jobId) return;

    const existing = await getScanJob(jobId);
    if (!existing || existing.status === "CANCELLED" || existing.status === "PAUSED") {
      return;
    }

    await recordQueueEventInPostgres({
      jobId,
      topic: "xtrike-scans",
      messageId: metadata.messageId,
      status: `CONSUMING_DELIVERY_${metadata.deliveryCount}`,
    });

    const stepped = await stepScanJob(jobId, message.batchLimit);
    if (
      stepped.status === "RUNNING" &&
      (stepped.progress?.filesPending ?? 0) > 0
    ) {
      await publishScanJobStepToQueue(stepped);
    }
  },
  {
    visibilityTimeoutSeconds: 300,
    retry: (_err, metadata) => {
      if (metadata.deliveryCount >= 4) return { acknowledge: true };
      return { afterSeconds: Math.min(120, metadata.deliveryCount * 15) };
    },
  }
);

export async function POST(request: Request) {
  return callbackHandler(request);
}
