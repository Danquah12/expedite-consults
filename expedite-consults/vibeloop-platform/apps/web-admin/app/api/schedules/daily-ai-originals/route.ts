import { handleSchedule } from '@vercel/schedules';
import { runDailyAiOriginalsSync } from '@/lib/daily-ai-originals-sync';

export const POST = handleSchedule(async (metadata) => {
  await runDailyAiOriginalsSync({
    executionId: metadata.executionId,
  });
});
