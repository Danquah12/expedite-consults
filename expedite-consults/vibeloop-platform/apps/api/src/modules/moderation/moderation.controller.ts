import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { CreateReportRequest, ResolveReportRequest } from '@vibeloop/shared';
import { AuthGuard, StaffGuard, SupabaseService } from '../../common/supabase.service';

@Controller()
export class ModerationController {
  constructor(private readonly supabase: SupabaseService) {}

  // SAFE-01: Submit Abuse Report
  @UseGuards(AuthGuard)
  @Post('reports')
  async createReport(@Req() req: any, @Body() body: CreateReportRequest) {
    if (!body.reason || body.reason.trim().length < 3) {
      throw new BadRequestException('Report reason is required (SAFE-01)');
    }

    const { data: report, error } = await this.supabase.admin
      .from('reports')
      .insert({
        reporter_id: req.user.id,
        target_type: body.targetType,
        target_id: body.targetId,
        reason: body.reason.trim(),
      })
      .select('*')
      .single();

    if (error) throw error;

    if (body.blockTargetUser && body.targetType === 'user' && body.targetId !== req.user.id) {
      await this.supabase.admin
        .from('blocks')
        .upsert({ blocker_id: req.user.id, blocked_id: body.targetId });
    }

    return report;
  }

  // SAFE-02: Block User
  @UseGuards(AuthGuard)
  @Post('blocks')
  async blockUser(@Req() req: any, @Body() body: { blockedUserId: string }) {
    if (!body.blockedUserId || body.blockedUserId === req.user.id) {
      throw new BadRequestException('Invalid block target (SAFE-02)');
    }
    await this.supabase.admin
      .from('blocks')
      .upsert({ blocker_id: req.user.id, blocked_id: body.blockedUserId });
    return { blocked: true };
  }

  // DATA-01: Request Account Deletion
  @UseGuards(AuthGuard)
  @Delete('users/me')
  async requestAccountDeletion(@Req() req: any) {
    const deletedAt = new Date().toISOString();
    await this.supabase.admin
      .from('users')
      .update({ status: 'pending_deletion', deleted_at: deletedAt })
      .eq('id', req.user.id);

    await this.supabase.admin
      .from('videos')
      .update({ status: 'removed' })
      .eq('creator_id', req.user.id);

    return { status: 'pending_deletion', deletedAt };
  }

  // ADMIN-01: Staff Moderation Queue
  @UseGuards(AuthGuard, StaffGuard)
  @Get('admin/reports')
  async listModerationQueue() {
    const { data } = await this.supabase.admin
      .from('reports')
      .select('*')
      .in('status', ['open', 'in_review'])
      .order('created_at', { ascending: true })
      .limit(50);

    return { items: data || [] };
  }

  // ADMIN-01 & ADMIN-02: Resolve Report + Write Immutable Audit Log
  @UseGuards(AuthGuard, StaffGuard)
  @Post('admin/reports/:id/resolve')
  async resolveReport(
    @Req() req: any,
    @Param('id') reportId: string,
    @Body() body: ResolveReportRequest
  ) {
    const { data: report } = await this.supabase.admin
      .from('reports')
      .select('*')
      .eq('id', reportId)
      .single();

    if (!report) {
      throw new BadRequestException('Report not found');
    }

    const nextReportStatus =
      body.action === 'dismiss_report'
        ? 'dismissed'
        : body.action === 'restrict_visibility'
        ? 'resolved_restricted'
        : 'resolved_removed';

    // Apply enforcement on target resource
    if (body.action === 'remove_content' && report.target_type === 'video') {
      await this.supabase.admin
        .from('videos')
        .update({ status: 'removed' })
        .eq('id', report.target_id);
    } else if (body.action === 'suspend_user' && report.target_type === 'user') {
      await this.supabase.admin
        .from('users')
        .update({ status: 'suspended' })
        .eq('id', report.target_id);
    }

    await this.supabase.admin
      .from('reports')
      .update({ status: nextReportStatus })
      .eq('id', reportId);

    // Record moderation action (SAFE-03)
    await this.supabase.admin.from('moderation_actions').insert({
      report_id: reportId,
      moderator_id: req.user.id,
      action: body.action,
      reason: body.reason,
    });

    // Record immutable audit log (ADMIN-02)
    await this.supabase.admin.from('audit_logs').insert({
      actor_id: req.user.id,
      action: body.action,
      resource_type: report.target_type,
      resource_id: report.target_id,
      metadata: { reportId, reason: body.reason },
    });

    return { reportId, status: nextReportStatus, logged: true };
  }
}
