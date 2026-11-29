export type MediaKind = "desk-setup" | "ux-system" | "nomad-balcony";

export interface CardAttachment {
  title: string;
  occasion?: string;
  message: string;
  senderName?: string;
  imageUrl: string;
  shareUrl?: string;
  envelopeColor?: string;
}

export interface UserProfile {
  handle: string;
  name: string;
  bio: string;
  location: string;
  website: string;
  joined: string;
  verified: boolean;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  isSuggested?: boolean;
  avatarVariant:
    | "alex"
    | "maya"
    | "john"
    | "sarah"
    | "elena"
    | "alexchen"
    | "david";
}

export interface Reply {
  id: string;
  authorHandle: string;
  authorName: string;
  authorVerified: boolean;
  content: string;
  timeAgo: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorHandle: string;
  content: string;
  timeAgo: string;
  createdAt: string;
  media?: MediaKind;
  cardAttachment?: CardAttachment;
  repliesCount: number;
  repostsCount: number;
  likesCount: number;
  liked: boolean;
  reposted: boolean;
  bookmarked: boolean;
  tags: string[];
  replies: Reply[];
}

export type NotificationType = "like" | "follow" | "repost" | "comment" | "mention";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  actorHandle: string;
  actorName: string;
  actorVerified: boolean;
  text: string;
  quote?: string;
  timeAgo: string;
  read: boolean;
  postId?: string;
}

export interface DirectMessage {
  id: string;
  senderHandle: string;
  text: string;
  timeAgo: string;
  createdAt: string;
}

export interface DMThread {
  id: string;
  participantHandle: string;
  lastMessageTime: string;
  unread: boolean;
  messages: DirectMessage[];
}

export interface TrendingTopic {
  id: string;
  category: string;
  topic: string;
  postsLabel: string;
}

export interface AppSettings {
  emailNotifications: boolean;
  pushNotifications: boolean;
  privateAccount: boolean;
  readReceipts: boolean;
  compactFeed: boolean;
}

export interface ConnectLnStore {
  currentUserHandle: string;
  users: Record<string, UserProfile>;
  posts: Post[];
  notifications: NotificationItem[];
  threads: DMThread[];
  trendingTopics: TrendingTopic[];
  settings: AppSettings;
}
