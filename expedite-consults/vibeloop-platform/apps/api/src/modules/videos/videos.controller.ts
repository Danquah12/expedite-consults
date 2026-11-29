import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Headers,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { CreateUploadSessionRequest, PublishVideoRequest } from '@vibeloop/shared';
import { AuthGuard, SupabaseService } from '../../common/supabase.service';
import { CloudflareStreamService } from './cloudflare-stream.service';

@Controller()
export class VideosController {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly stream: CloudflareStreamService
  ) {}

  @UseGuards(AuthGuard)
  @Post('videos/upload-session')
  async createUploadSession(@Req() req: any, @Body() body: CreateUploadSessionRequest) {
    const { providerAssetId, uploadUrl } = await this.stream.createDirectUploadSession(
      req.user.id,
      body.sizeBytes,
      body.estimatedDurationSeconds
    );

    const { data: video, error } = await this.supabase.admin
      .from('videos')
      .insert({
        creator_id: req.user.id,
        status: 'uploading',
        duration: body.estimatedDurationSeconds,
      })
      .select('id')
      .single();

    if (error || !video) throw error;

    await this.supabase.admin.from('video_assets').insert({
      video_id: video.id,
      provider_asset_id: providerAssetId,
      size_bytes: body.sizeBytes,
    });

    return {
      videoId: video.id,
      providerAssetId,
      uploadUrl,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    };
  }

  @UseGuards(AuthGuard)
  @Post('videos')
  async publishMetadata(@Req() req: any, @Body() body: PublishVideoRequest) {
    const { data: existing } = await this.supabase.admin
      .from('videos')
      .select('id, creator_id, status')
      .eq('id', body.videoId)
      .single();

    if (!existing || existing.creator_id !== req.user.id) {
      throw new ForbiddenException('Not authorized to edit this video (VID-04)');
    }

    const nextStatus = existing.status === 'uploading' ? 'processing' : existing.status;
    await this.supabase.admin
      .from('videos')
      .update({
        caption: body.caption.slice(0, 500),
        visibility: body.visibility,
        status: nextStatus,
      })
      .eq('id', body.videoId);

    return { videoId: body.videoId, status: nextStatus };
  }

  @Get('videos/:id')
  async getVideo(@Param('id') id: string) {
    const { data } = await this.supabase.admin
      .from('videos')
      .select('*, video_assets(*), profiles!videos_creator_id_fkey(*)')
      .eq('id', id)
      .single();
    return data;
  }

  @UseGuards(AuthGuard)
  @Delete('videos/:id')
  async deleteVideo(@Req() req: any, @Param('id') id: string) {
    const { data: existing } = await this.supabase.admin
      .from('videos')
      .select('creator_id')
      .eq('id', id)
      .single();

    if (!existing || existing.creator_id !== req.user.id) {
      throw new ForbiddenException('Cannot delete another creator video (VID-04)');
    }

    await this.supabase.admin.from('videos').update({ status: 'removed' }).eq('id', id);
    return { deleted: true };
  }

  /**
   * Cloudflare Stream Signed Webhook Receiver (VID-02, SAFE-03)
   */
  @Post('/webhooks/cloudflare')
  async handleCloudflareWebhook(
    @Headers('stream-webhook-signature') sig: string | undefined,
    @Req() req: any,
    @Body() payload: { uid: string; readyToStream: boolean; duration?: number }
  ) {
    const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(payload);
    this.stream.verifyWebhookSignature(sig, rawBody);

    if (payload.readyToStream) {
      const { data: asset } = await this.supabase.admin
        .from('video_assets')
        .update({
          playback_id: payload.uid,
          thumbnail_url: this.stream.buildThumbnailUrl(payload.uid),
          ready_at: new Date().toISOString(),
        })
        .eq('provider_asset_id', payload.uid)
        .select('video_id')
        .single();

      if (asset) {
        await this.supabase.admin
          .from('videos')
          .update({
            status: 'published',
            duration: payload.duration ?? 0,
            published_at: new Date().toISOString(),
          })
          .eq('id', asset.video_id);
      }
    }

    return { received: true };
  }
}
