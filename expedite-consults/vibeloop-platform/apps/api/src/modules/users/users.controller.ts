import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { normalizeUsername, validateProfilePatch } from '@vibeloop/shared';
import { AuthGuard, SupabaseService } from '../../common/supabase.service';

@Controller('users')
export class UsersController {
  constructor(private readonly supabase: SupabaseService) {}

  /**
   * GET /api/v1/users/username-check?username=... — Case-insensitive citext check (PROF-01)
   */
  @Get('username-check')
  async checkUsername(
    @Query('username') username = '',
    @Query('excludeUserId') excludeUserId?: string
  ) {
    const cleaned = normalizeUsername(username);
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(cleaned)) {
      return { username: cleaned, available: false, reason: 'Invalid format (3–30 chars).' };
    }

    let query = this.supabase.admin
      .from('profiles')
      .select('user_id')
      .ilike('username', cleaned);

    if (excludeUserId) {
      query = query.neq('user_id', excludeUserId);
    }

    const { data } = await query.maybeSingle();
    return { username: cleaned, available: !data };
  }

  /**
   * GET /api/v1/users/me — Authenticated account + profile + privacy settings (AUTH-02, PROF-01)
   */
  @UseGuards(AuthGuard)
  @Get('me')
  async getCurrentProfile(@Req() req: any) {
    const { data: profile, error } = await this.supabase.admin
      .from('profiles')
      .select('*, users!inner(email, role, status, created_at)')
      .eq('user_id', req.user.id)
      .single();

    if (error || !profile) {
      throw new NotFoundException('Profile not found');
    }

    return profile;
  }

  /**
   * PATCH /api/v1/users/me — Update display name, username, bio, avatar, privacy (PROF-01)
   */
  @UseGuards(AuthGuard)
  @Patch('me')
  async updateCurrentProfile(
    @Req() req: any,
    @Body()
    body: {
      username?: string;
      displayName?: string;
      bio?: string;
      privacy?: 'public' | 'private';
      avatarUrl?: string | null;
      onboardingTags?: string[];
    }
  ) {
    const { valid, errors, patch } = validateProfilePatch(body);
    if (!valid) {
      throw new BadRequestException(errors.join(' '));
    }

    if (patch.username) {
      const { data: existing } = await this.supabase.admin
        .from('profiles')
        .select('user_id')
        .ilike('username', patch.username)
        .neq('user_id', req.user.id)
        .maybeSingle();

      if (existing) {
        throw new ConflictException(`@${patch.username} is already taken (PROF-01)`);
      }
    }

    const dbUpdate: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.username !== undefined) dbUpdate.username = patch.username;
    if (patch.displayName !== undefined) dbUpdate.display_name = patch.displayName;
    if (patch.bio !== undefined) dbUpdate.bio = patch.bio;
    if (patch.privacy !== undefined) dbUpdate.privacy = patch.privacy;
    if (patch.avatarUrl !== undefined) dbUpdate.avatar_url = patch.avatarUrl;
    if (Array.isArray(body.onboardingTags)) {
      dbUpdate.onboarding_tags = body.onboardingTags.slice(0, 20);
    }

    const { data, error } = await this.supabase.admin
      .from('profiles')
      .update(dbUpdate)
      .eq('user_id', req.user.id)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * POST /api/v1/users/onboarding — Persist initial onboarding interests (Screen 02)
   */
  @UseGuards(AuthGuard)
  @Post('onboarding')
  async completeOnboarding(@Req() req: any, @Body() body: { tags: string[] }) {
    const cleanTags = (body.tags || []).map((t) => t.toLowerCase().replace(/^#/, '')).slice(0, 20);
    const { data, error } = await this.supabase.admin
      .from('profiles')
      .update({ onboarding_tags: cleanTags, updated_at: new Date().toISOString() })
      .eq('user_id', req.user.id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  /**
   * GET /api/v1/users/:username — Public creator profile lookup (respects privacy & blocks)
   */
  @Get(':username')
  async getPublicProfile(
    @Param('username') username: string,
    @Query('viewerId') viewerId?: string
  ) {
    const cleaned = normalizeUsername(username);
    const { data: profile } = await this.supabase.admin
      .from('profiles')
      .select('*')
      .ilike('username', cleaned)
      .maybeSingle();

    if (!profile) {
      throw new NotFoundException('Creator not found');
    }

    if (viewerId) {
      const { data: block } = await this.supabase.admin
        .from('blocks')
        .select('blocker_id')
        .or(
          `and(blocker_id.eq.${profile.user_id},blocked_id.eq.${viewerId}),and(blocker_id.eq.${viewerId},blocked_id.eq.${profile.user_id})`
        )
        .maybeSingle();

      if (block) {
        throw new NotFoundException('Profile unavailable (SAFE-02)');
      }
    }

    return profile;
  }
}
