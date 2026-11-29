import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { CreateCommentRequest } from '@vibeloop/shared';
import { AuthGuard, SupabaseService } from '../../common/supabase.service';

@Controller()
export class SocialController {
  constructor(private readonly supabase: SupabaseService) {}

  // SOC-01: Like Video
  @UseGuards(AuthGuard)
  @Post('videos/:id/likes')
  async likeVideo(@Req() req: any, @Param('id') videoId: string) {
    await this.supabase.admin
      .from('likes')
      .upsert({ user_id: req.user.id, video_id: videoId });
    return { liked: true };
  }

  // SOC-01: Unlike Video
  @UseGuards(AuthGuard)
  @Delete('videos/:id/likes')
  async unlikeVideo(@Req() req: any, @Param('id') videoId: string) {
    await this.supabase.admin
      .from('likes')
      .delete()
      .match({ user_id: req.user.id, video_id: videoId });
    return { liked: false };
  }

  // SOC-02: List Comments
  @Get('videos/:id/comments')
  async listComments(@Param('id') videoId: string, @Query('cursor') cursor?: string) {
    let query = this.supabase.admin
      .from('comments')
      .select('*, profiles:author_id(username, display_name, avatar_url)')
      .eq('video_id', videoId)
      .eq('status', 'visible')
      .order('created_at', { ascending: false })
      .limit(25);

    if (cursor) query = query.lt('created_at', cursor);
    const { data } = await query;
    return {
      items: data || [],
      nextCursor: data && data.length === 25 ? data[data.length - 1].created_at : null,
    };
  }

  // SOC-02: Create Comment or Reply
  @UseGuards(AuthGuard)
  @Post('videos/:id/comments')
  async createComment(
    @Req() req: any,
    @Param('id') videoId: string,
    @Body() body: CreateCommentRequest
  ) {
    const trimmed = (body.body || '').trim();
    if (!trimmed || trimmed.length > 400) {
      throw new BadRequestException('Comment must be 1–400 characters (SOC-02)');
    }
    const { data, error } = await this.supabase.admin
      .from('comments')
      .insert({
        video_id: videoId,
        author_id: req.user.id,
        parent_id: body.parentId || null,
        body: trimmed,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  // SOC-03: Follow Creator
  @UseGuards(AuthGuard)
  @Post('users/:id/follow')
  async followUser(@Req() req: any, @Param('id') targetUserId: string) {
    if (req.user.id === targetUserId) {
      throw new BadRequestException('Cannot follow yourself (SOC-03)');
    }
    await this.supabase.admin
      .from('follows')
      .upsert({ follower_id: req.user.id, followed_id: targetUserId });
    return { following: true };
  }

  // SOC-04: Bookmark Video
  @UseGuards(AuthGuard)
  @Post('videos/:id/bookmarks')
  async bookmarkVideo(@Req() req: any, @Param('id') videoId: string) {
    await this.supabase.admin
      .from('bookmarks')
      .upsert({ user_id: req.user.id, video_id: videoId });
    return { bookmarked: true };
  }

  // DISC-01: Search Users, Captions & Hashtags
  @Get('search')
  async search(@Query('q') q = '') {
    const term = q.trim().replace(/^[@#]/, '');
    if (!term) return { users: [], hashtags: [], videos: [] };

    const [{ data: users }, { data: hashtags }, { data: videos }] = await Promise.all([
      this.supabase.admin
        .from('profiles')
        .select('user_id, username, display_name, avatar_url, followers_count')
        .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
        .limit(10),
      this.supabase.admin
        .from('hashtags')
        .select('id, normalized_name, videos_count')
        .ilike('normalized_name', `%${term}%`)
        .limit(10),
      this.supabase.admin
        .from('videos')
        .select('id, creator_id, caption, views_count, likes_count')
        .eq('status', 'published')
        .eq('visibility', 'public')
        .ilike('caption', `%${term}%`)
        .limit(15),
    ]);

    return {
      users: users || [],
      hashtags: hashtags || [],
      videos: videos || [],
    };
  }
}
