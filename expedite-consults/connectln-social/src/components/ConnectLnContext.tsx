"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  AppSettings,
  DMThread,
  MediaKind,
  NotificationItem,
  Post,
  TrendingTopic,
  UserProfile,
} from "@/lib/types";

interface ConnectLnContextValue {
  ready: boolean;
  users: Record<string, UserProfile>;
  currentUserHandle: string;
  currentUser: UserProfile | null;
  posts: Post[];
  notifications: NotificationItem[];
  unreadCount: number;
  threads: DMThread[];
  trendingTopics: TrendingTopic[];
  settings: AppSettings;
  composerOpen: boolean;
  openComposer: () => void;
  closeComposer: () => void;
  dockOpen: boolean;
  setDockOpen: (open: boolean) => void;
  activeDockHandle: string | null;
  openDockThread: (handle: string) => void;
  createPost: (content: string, media?: MediaKind) => Promise<boolean>;
  toggleLike: (postId: string) => Promise<void>;
  toggleRepost: (postId: string) => Promise<void>;
  toggleBookmark: (postId: string) => Promise<void>;
  addReply: (postId: string, content: string) => Promise<boolean>;
  toggleFollow: (handle: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  sendMessage: (participantHandle: string, text: string) => Promise<boolean>;
  markThreadRead: (participantHandle: string) => Promise<void>;
  updateProfile: (data: {
    name: string;
    bio: string;
    location: string;
    website: string;
  }) => Promise<boolean>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<boolean>;
  refreshAll: () => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = {
  emailNotifications: true,
  pushNotifications: true,
  privateAccount: false,
  readReceipts: true,
  compactFeed: false,
};

const ConnectLnContext = createContext<ConnectLnContextValue | null>(null);

export function ConnectLnProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [users, setUsers] = useState<Record<string, UserProfile>>({});
  const [currentUserHandle, setCurrentUserHandle] = useState("alexmorgan");
  const [posts, setPosts] = useState<Post[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [threads, setThreads] = useState<DMThread[]>([]);
  const [trendingTopics, setTrendingTopics] = useState<TrendingTopic[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [composerOpen, setComposerOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [activeDockHandle, setActiveDockHandle] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      const [postsRes, notifsRes, msgsRes] = await Promise.all([
        fetch("/api/posts", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
        fetch("/api/messages", { cache: "no-store" }),
      ]);

      if (postsRes.ok) {
        const pData = await postsRes.json();
        setPosts(pData.posts ?? []);
        setUsers(pData.users ?? {});
        setCurrentUserHandle(pData.currentUserHandle ?? "alexmorgan");
        setTrendingTopics(pData.trendingTopics ?? []);
        if (pData.settings) setSettings(pData.settings);
      }

      if (notifsRes.ok) {
        const nData = await notifsRes.json();
        setNotifications(nData.notifications ?? []);
      }

      if (msgsRes.ok) {
        const mData = await msgsRes.json();
        setThreads(mData.threads ?? []);
      }
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const currentUser = users[currentUserHandle] ?? null;

  const openComposer = useCallback(() => setComposerOpen(true), []);
  const closeComposer = useCallback(() => setComposerOpen(false), []);

  const openDockThread = useCallback(async (handle: string) => {
    if (!handle) {
      setActiveDockHandle(null);
      setDockOpen(true);
      return;
    }
    setActiveDockHandle(handle);
    setDockOpen(true);
    setThreads((prev) =>
      prev.map((t) =>
        t.participantHandle === handle ? { ...t, unread: false } : t
      )
    );
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "markRead", participantHandle: handle }),
    });
  }, []);

  const createPost = useCallback(async (content: string, media?: MediaKind) => {
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", content, media }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    setPosts(data.posts ?? []);
    return true;
  }, []);

  const toggleLike = useCallback(async (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              liked: !p.liked,
              likesCount: Math.max(0, p.likesCount + (p.liked ? -1 : 1)),
            }
          : p
      )
    );
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "like", postId }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts ?? []);
    }
  }, []);

  const toggleRepost = useCallback(async (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              reposted: !p.reposted,
              repostsCount: Math.max(
                0,
                p.repostsCount + (p.reposted ? -1 : 1)
              ),
            }
          : p
      )
    );
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "repost", postId }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts ?? []);
    }
  }, []);

  const toggleBookmark = useCallback(async (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, bookmarked: !p.bookmarked } : p
      )
    );
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "bookmark", postId }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts ?? []);
    }
  }, []);

  const addReply = useCallback(async (postId: string, content: string) => {
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reply",
        postId,
        replyContent: content,
      }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    setPosts(data.posts ?? []);
    return true;
  }, []);

  const toggleFollow = useCallback(
    async (handle: string) => {
      setUsers((prev) => {
        const target = prev[handle];
        const me = prev[currentUserHandle];
        if (!target || !me) return prev;
        const nextFollow = !target.isFollowing;
        return {
          ...prev,
          [handle]: {
            ...target,
            isFollowing: nextFollow,
            followersCount: Math.max(
              0,
              target.followersCount + (nextFollow ? 1 : -1)
            ),
          },
          [currentUserHandle]: {
            ...me,
            followingCount: Math.max(
              0,
              me.followingCount + (nextFollow ? 1 : -1)
            ),
          },
        };
      });

      const res = await fetch("/api/users/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleFollow", handle }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.users) setUsers(data.users);
      }
    },
    [currentUserHandle]
  );

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications ?? []);
    }
  }, []);

  const markNotificationRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId: id }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications ?? []);
    }
  }, []);

  const sendMessage = useCallback(
    async (participantHandle: string, text: string) => {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          participantHandle,
          text,
        }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      setThreads(data.threads ?? []);
      return true;
    },
    []
  );

  const markThreadRead = useCallback(async (participantHandle: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.participantHandle === participantHandle ? { ...t, unread: false } : t
      )
    );
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "markRead", participantHandle }),
    });
  }, []);

  const updateProfile = useCallback(
    async (data: {
      name: string;
      bio: string;
      location: string;
      website: string;
    }) => {
      const res = await fetch("/api/users/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateProfile", ...data }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      if (json.users) setUsers(json.users);
      return true;
    },
    []
  );

  const updateSettings = useCallback(async (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    const res = await fetch("/api/users/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateSettings", settings: partial }),
    });
    if (!res.ok) return false;
    const json = await res.json();
    if (json.settings) setSettings(json.settings);
    return true;
  }, []);

  const value = useMemo<ConnectLnContextValue>(
    () => ({
      ready,
      users,
      currentUserHandle,
      currentUser,
      posts,
      notifications,
      unreadCount,
      threads,
      trendingTopics,
      settings,
      composerOpen,
      openComposer,
      closeComposer,
      dockOpen,
      setDockOpen,
      activeDockHandle,
      openDockThread,
      createPost,
      toggleLike,
      toggleRepost,
      toggleBookmark,
      addReply,
      toggleFollow,
      markAllNotificationsRead,
      markNotificationRead,
      sendMessage,
      markThreadRead,
      updateProfile,
      updateSettings,
      refreshAll,
    }),
    [
      ready,
      users,
      currentUserHandle,
      currentUser,
      posts,
      notifications,
      unreadCount,
      threads,
      trendingTopics,
      settings,
      composerOpen,
      openComposer,
      closeComposer,
      dockOpen,
      activeDockHandle,
      openDockThread,
      createPost,
      toggleLike,
      toggleRepost,
      toggleBookmark,
      addReply,
      toggleFollow,
      markAllNotificationsRead,
      markNotificationRead,
      sendMessage,
      markThreadRead,
      updateProfile,
      updateSettings,
      refreshAll,
    ]
  );

  return (
    <ConnectLnContext.Provider value={value}>
      {children}
    </ConnectLnContext.Provider>
  );
}

export function useConnectLn(): ConnectLnContextValue {
  const ctx = useContext(ConnectLnContext);
  if (!ctx) {
    throw new Error("useConnectLn must be used within a ConnectLnProvider");
  }
  return ctx;
}
