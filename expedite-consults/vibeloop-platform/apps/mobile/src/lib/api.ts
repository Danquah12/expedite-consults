import { BRAND_CONFIG } from '@vibeloop/shared';
import type {
  CreateReportRequest,
  CreateUploadSessionRequest,
  CreateUploadSessionResponse,
  CursorPage,
  FeedVideoDTO,
  PublishVideoRequest,
} from '@vibeloop/shared';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }
  return res.status === 204 ? ({} as T) : ((await res.json()) as T);
}

export const vibeApi = {
  getFeed: (mode: 'for_you' | 'following', cursor?: string, token?: string) =>
    request<CursorPage<FeedVideoDTO>>(
      mode === 'following'
        ? `/feed/following${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`
        : `/feed${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
      {},
      token
    ),

  createUploadSession: (payload: CreateUploadSessionRequest, token: string) => {
    if (payload.sizeBytes > BRAND_CONFIG.mediaLimits.maxUploadSizeBytes) {
      throw new Error('Clip exceeds 150 MB limit (VID-01)');
    }
    if (payload.estimatedDurationSeconds > BRAND_CONFIG.mediaLimits.maxDurationSeconds) {
      throw new Error('Clip exceeds 60 second limit (VID-01)');
    }
    return request<CreateUploadSessionResponse>(
      '/videos/upload-session',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  publishVideo: (payload: PublishVideoRequest, token: string) =>
    request<{ videoId: string; status: string }>(
      '/videos',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  toggleLike: (videoId: string, like: boolean, token: string) =>
    request(`/videos/${videoId}/likes`, { method: like ? 'POST' : 'DELETE' }, token),

  submitReport: (payload: CreateReportRequest, token: string) =>
    request('/reports', { method: 'POST', body: JSON.stringify(payload) }, token),

  requestAccountDeletion: (token: string) =>
    request('/users/me', { method: 'DELETE' }, token),
};
