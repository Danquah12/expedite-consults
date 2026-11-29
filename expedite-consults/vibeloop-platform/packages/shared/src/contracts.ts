/**
 * Shared Domain Entities & REST API Contracts (SRS Sections 3, 4 & 5)
 */

export type AccountStatus = 'active' | 'suspended' | 'pending_deletion' | 'deleted';
export type AccountRole = 'user' | 'moderator' | 'admin';
export type ProfilePrivacy = 'public' | 'private';
export type VideoVisibility = 'public' | 'followers_only' | 'private';
export type VideoStatus =
  | 'uploading'
  | 'processing'
  | 'held_for_review'
  | 'published'
  | 'unpublished'
  | 'removed';

export type ReportTargetType = 'video' | 'comment' | 'user';
export type ReportStatus =
  | 'open'
  | 'in_review'
  | 'resolved_removed'
  | 'resolved_restricted'
  | 'dismissed';

export type ModerationActionType =
  | 'approve'
  | 'remove_content'
  | 'restrict_visibility'
  | 'suspend_user'
  | 'unsuspend_user'
  | 'dismiss_report';

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ProfileDTO {
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  privacy: ProfilePrivacy;
  followersCount: number;
  followingCount: number;
  likesReceivedCount: number;
  isFollowedByViewer?: boolean;
}

export interface FeedVideoDTO {
  id: string;
  creator: Pick<ProfileDTO, 'userId' | 'username' | 'displayName' | 'avatarUrl' | 'isFollowedByViewer'>;
  caption: string;
  hashtags: string[];
  duration: number;
  playbackUrl: string;
  thumbnailUrl: string | null;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  likedByViewer: boolean;
  bookmarkedByViewer: boolean;
  rankingScore?: number;
  publishedAt: string;
}

export interface CreateUploadSessionRequest {
  filename: string;
  mimeType: 'video/mp4' | 'video/quicktime';
  sizeBytes: number;
  estimatedDurationSeconds: number;
}

export interface CreateUploadSessionResponse {
  videoId: string;
  providerAssetId: string;
  uploadUrl: string;
  expiresAt: string;
}

export interface PublishVideoRequest {
  videoId: string;
  caption: string;
  hashtags: string[];
  visibility: VideoVisibility;
}

export interface CreateCommentRequest {
  body: string;
  parentId?: string | null;
}

export interface CreateReportRequest {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  blockTargetUser?: boolean;
}

export interface ResolveReportRequest {
  action: ModerationActionType;
  reason: string;
}
