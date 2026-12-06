import { handleSchedule } from '@vercel/schedules'
import { runScannerHealthCheck } from '../../src/scannerHealthCheck.js'
import { drainPendingXtrikeCheckpoints } from '../../src/xtrikeRepoEngine.js'

export const maxDuration = 300

/**
 * Private scheduled function (Vercel Schedules, every 15 minutes).
 * Only Vercel's scheduler can invoke it — there is no public URL.
 */
export const POST = handleSchedule(async metadata => {
  // Skip occurrences delivered long after their slot (e.g. a backlog after an outage)
  if (Date.now() - metadata.scheduledAt.getTime() > 20 * 60 * 1000) {
    console.log(`Skipping stale scanner-health occurrence ${metadata.executionId} scheduled ${metadata.scheduledAt.toISOString()}`)
    return
  }
  await runScannerHealthCheck(metadata.executionId)
  await drainPendingXtrikeCheckpoints({ maxJobs: 4, maxSlicesPerJob: 6, timeBudgetMs: 90_000 }).catch(() => null)
})
