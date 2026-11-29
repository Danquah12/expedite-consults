import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { BRAND_CONFIG } from '@vibeloop/shared';

@Injectable()
export class CloudflareStreamService {
  private readonly accountId = process.env.CLOUDFLARE_ACCOUNT_ID || '';
  private readonly apiToken = process.env.CLOUDFLARE_STREAM_API_TOKEN || '';
  private readonly webhookSecret = process.env.CLOUDFLARE_STREAM_WEBHOOK_SECRET || '';
  private readonly subdomain =
    process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN || 'customer-demo.cloudflarestream.com';

  /**
   * Creates a short-lived direct creator upload URL enforcing 60s max duration (VID-01).
   */
  async createDirectUploadSession(userId: string, sizeBytes: number, durationSeconds: number) {
    if (sizeBytes > BRAND_CONFIG.mediaLimits.maxUploadSizeBytes) {
      throw new BadRequestException('Upload exceeds 150 MB limit (VID-01)');
    }
    if (durationSeconds > BRAND_CONFIG.mediaLimits.maxDurationSeconds) {
      throw new BadRequestException('Video exceeds 60 second limit (VID-01)');
    }

    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${this.accountId}/stream/direct_upload`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        maxDurationSeconds: BRAND_CONFIG.mediaLimits.maxDurationSeconds,
        creator: userId,
        requireSignedURLs: false,
      }),
    });

    const payload = (await response.json()) as {
      success: boolean;
      result?: { uid: string; uploadURL: string };
    };

    if (!payload.success || !payload.result) {
      throw new BadRequestException('Unable to provision Cloudflare Stream upload session');
    }

    return {
      providerAssetId: payload.result.uid,
      uploadUrl: payload.result.uploadURL,
    };
  }

  /**
   * Verifies `Stream-Webhook-Signature` HMAC-SHA256 header (SRS Section 5).
   */
  verifyWebhookSignature(signatureHeader: string | undefined, rawBody: string): void {
    if (!signatureHeader || !this.webhookSecret) {
      throw new UnauthorizedException('Missing Stream-Webhook-Signature');
    }
    const parts = Object.fromEntries(
      signatureHeader.split(',').map((kv) => kv.trim().split('=') as [string, string])
    );
    if (!parts.time || !parts.sig1) {
      throw new UnauthorizedException('Malformed Stream-Webhook-Signature');
    }

    const signedSource = `${parts.time}.${rawBody}`;
    const expected = createHmac('sha256', this.webhookSecret).update(signedSource).digest('hex');

    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(parts.sig1, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid Cloudflare Stream webhook signature');
    }
  }

  buildHlsPlaybackUrl(playbackId: string): string {
    return `https://${this.subdomain}/${playbackId}/manifest/video.m3u8`;
  }

  buildThumbnailUrl(playbackId: string): string {
    return `https://${this.subdomain}/${playbackId}/thumbnails/thumbnail.jpg?height=720`;
  }
}
