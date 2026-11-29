import { Module } from '@nestjs/common';
import { SupabaseService } from './common/supabase.service';
import { CloudflareStreamService } from './modules/videos/cloudflare-stream.service';
import { VideosController } from './modules/videos/videos.controller';
import { FeedController } from './modules/feed/feed.controller';
import { SocialController } from './modules/social/social.controller';
import { ModerationController } from './modules/moderation/moderation.controller';
import { UsersController } from './modules/users/users.controller';

@Module({
  controllers: [
    UsersController,
    FeedController,
    VideosController,
    SocialController,
    ModerationController,
  ],
  providers: [SupabaseService, CloudflareStreamService],
})
export class AppModule {}
