import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { rankEligibleFeed } from '@vibeloop/shared';
import { AuthGuard, SupabaseService } from '../../common/supabase.service';
import { CloudflareStreamService } from '../videos/cloudflare-stream.service';

@Controller('feed')
export class FeedController {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly stream: CloudflareStreamService
  ) {}

  /**
   * GET /api/v1/feed — Ranked For You feed (FEED-01)
   * Uses cursor-based pagination + 100-pt ranking model + block filtering (SAFE-02).
   */
  @Get()
  async getForYouFeed(@Query('cursor') cursor?: string, @Query('viewerId') viewerId?: string) {
    let blockedIds: string[] = [];
    let preferredHashtags: string[] = [];
    let followedIds: string[] = [];

    if (viewerId) {
      const [{ data: blocks }, { data: profile }, { data: follows }] = await Promise.all([
        this.supabase.admin.from('blocks').select('blocked_id').eq('blocker_id', viewerId),
        this.supabase.admin.from('profiles').select('onboarding_tags').eq('user_id', viewerId).single(),
        this.supabase.admin.from('follows').select('followed_id').eq('follower_id', viewerId),
      ]);
      blockedIds = (blocks || []).map((b: any) => b.blocked_id);
      preferredHashtags = profile?.onboarding_tags || [];
      followedIds = (follows || []).map((f: any) => f.followed_id);
    }

    let query = this.supabase.admin
      .from('videos')
      .select('*, video_assets(playback_id, thumbnail_url)')
      .eq('status', 'published')
      .eq('visibility', 'public')
      .order('published_at', { ascending: false })
      .limit(50);

    if (cursor) {
      query = query.lt('published_at', cursor);
    }

    const { data: rows } = await query;
    const candidates = (rows || []).map((r: any) => ({
      id: r.id,
      creatorId: r.creator_id,
      caption: r.caption,
      status: r.status,
      visibility: r.visibility,
      duration: Number(r.duration),
      hashtags: [],
      viewsCount: Number(r.views_count),
      completionRate: Number(r.completion_rate),
      likesCount: r.likes_count,
      commentsCount: r.comments_count,
      bookmarksCount: r.bookmarks_count,
      sharesCount: r.shares_count,
      publishedAt: r.published_at || r.created_at,
      playbackUrl: r.video_assets?.playback_id
        ? this.stream.buildHlsPlaybackUrl(r.video_assets.playback_id)
        : '',
      thumbnailUrl: r.video_assets?.thumbnail_url || null,
    }));

    const ranked = rankEligibleFeed(candidates, {
      preferredHashtags,
      followedCreatorIds: followedIds,
      blockedUserIds: blockedIds,
    });

    const page = ranked.slice(0, 15);
    const nextCursor = page.length === 15 ? String(page[page.length - 1].publishedAt) : null;
    return { items: page, nextCursor };
  }

  /**
   * GET /api/v1/feed/following — Videos from followed accounts (FEED-02)
   */
  @UseGuards(AuthGuard)
  @Get('following')
  async getFollowingFeed(@Req() req: any, @Query('cursor') cursor?: string) {
    const { data: follows } = await this.supabase.admin
      .from('follows')
      .select('followed_id')
      .eq('follower_id', req.user.id);

    const followedIds = (follows || []).map((f: any) => f.followed_id);
    if (followedIds.length === 0) {
      return { items: [], nextCursor: null };
    }

    let query = this.supabase.admin
      .from('videos')
      .select('*, video_assets(playback_id, thumbnail_url)')
      .in('creator_id', followedIds)
      .eq('status', 'published')
      .in('visibility', ['public', 'followers_only'])
      .order('published_at', { ascending: false })
      .limit(15);

    if (cursor) {
      query = query.lt('published_at', cursor);
    }

    const { data: items } = await query;
    const nextCursor =
      items && items.length === 15 ? items[items.length - 1].published_at : null;
    return { items: items || [], nextCursor };
  }
}
