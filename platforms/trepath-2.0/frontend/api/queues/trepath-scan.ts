import { handleCallback } from '@vercel/queue'
import { pgPutJson } from '../../src/postgresStore.js'

export const maxDuration = 60

export const POST = handleCallback(
  async (
    message: { job_id?: string; scan_id?: number | null; target_host?: string; requested_mode?: string },
    metadata: { messageId: string; deliveryCount: number }
  ) => {
    const jobId = String(message?.job_id || '').trim()
    if (!jobId) return
    await pgPutJson('trepath-queue-deliveries', jobId, {
      job_id: jobId,
      scan_id: message?.scan_id ?? null,
      target_host: message?.target_host ?? '',
      requested_mode: message?.requested_mode ?? 'passive',
      message_id: metadata.messageId,
      delivery_count: metadata.deliveryCount,
      delivered_at: new Date().toISOString(),
      status: 'DELIVERED_TO_TREPATH_CONSUMER',
    })
  },
  {
    visibilityTimeoutSeconds: 60,
    retry: (_err, metadata) => {
      if (metadata.deliveryCount >= 3) return { acknowledge: true }
      return { afterSeconds: Math.min(60, metadata.deliveryCount * 10) }
    },
  }
)
