import { handleSchedule } from '@vercel/schedules';
import { runGlobalDailyVideoSync } from '@/lib/global-daily-video-sync';

export const POST = handleSchedule(async (metadata) => {
  await runGlobalDailyVideoSync({
    executionId: metadata.executionId,
    maxNewVideos: 16,
  });
});
