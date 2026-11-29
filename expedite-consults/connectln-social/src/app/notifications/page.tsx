"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AtSign,
  Check,
  Heart,
  MessageCircle,
  Repeat2,
  UserPlus,
} from "lucide-react";
import { useConnectLn } from "@/components/ConnectLnContext";
import { UserAvatar, VerifiedBadge } from "@/components/ConnectLnArtwork";
import type { NotificationType } from "@/lib/types";

type FilterTab = "All" | "Mentions" | "Likes" | "Reposts" | "Follows";

const FILTER_TABS: FilterTab[] = [
  "All",
  "Mentions",
  "Likes",
  "Reposts",
  "Follows",
];

function NotificationIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case "like":
      return <Heart className="h-4 w-4 fill-[#EF4444] text-[#EF4444]" />;
    case "follow":
      return <UserPlus className="h-4 w-4 text-[#2563EB]" />;
    case "repost":
      return <Repeat2 className="h-4 w-4 text-emerald-600" />;
    case "comment":
      return <MessageCircle className="h-4 w-4 text-[#2563EB]" />;
    case "mention":
      return <AtSign className="h-4 w-4 text-[#2563EB]" />;
  }
}

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    users,
    markAllNotificationsRead,
    markNotificationRead,
    toggleFollow,
  } = useConnectLn();

  const [activeFilter, setActiveFilter] = useState<FilterTab>("All");

  const filteredNotifications = useMemo(() => {
    switch (activeFilter) {
      case "Mentions":
        return notifications.filter(
          (n) => n.type === "mention" || n.type === "comment"
        );
      case "Likes":
        return notifications.filter((n) => n.type === "like");
      case "Reposts":
        return notifications.filter((n) => n.type === "repost");
      case "Follows":
        return notifications.filter((n) => n.type === "follow");
      default:
        return notifications;
    }
  }, [notifications, activeFilter]);

  return (
    <div>
      {/* Header */}
      <div className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 px-4 pt-4 pb-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#EF4444] px-2 py-0.5 text-xs font-bold text-white">
                {unreadCount} new
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => void markAllNotificationsRead()}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF] disabled:cursor-default disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            Mark all as read
          </button>
        </div>

        {/* Exact Filter Pills */}
        <div className="mt-3.5 flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFilter(tab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#2563EB] text-white shadow-xs"
                    : "border border-[#E5E7EB] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notification List */}
      {filteredNotifications.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-sm font-bold text-[#0F172A]">
            No {activeFilter.toLowerCase()} yet
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Activity matching this filter will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5E7EB]">
          {filteredNotifications.map((item) => {
            const actor = users[item.actorHandle];
            return (
              <div
                key={item.id}
                onClick={() => {
                  if (!item.read) void markNotificationRead(item.id);
                }}
                className={`flex items-start justify-between gap-3 px-4 py-4 transition cursor-pointer ${
                  item.read
                    ? "bg-white hover:bg-[#F8FAFC]"
                    : "bg-[#EFF6FF]/60 hover:bg-[#EFF6FF]"
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white border border-[#E5E7EB]">
                    <NotificationIcon type={item.type} />
                  </div>

                  <Link
                    href={`/profile/${item.actorHandle}`}
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0"
                  >
                    <UserAvatar
                      variant={actor?.avatarVariant ?? "sarah"}
                      name={item.actorName}
                      size={40}
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-[#0F172A]">
                      <Link
                        href={`/profile/${item.actorHandle}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-bold hover:underline"
                      >
                        {item.actorName}
                        {item.actorVerified && <VerifiedBadge size={14} />}
                      </Link>{" "}
                      <span className="text-[#475569]">{item.text}</span>
                    </p>

                    {item.quote && (
                      <p className="mt-1.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-xs leading-relaxed text-[#475569]">
                        &ldquo;{item.quote}&rdquo;
                      </p>
                    )}

                    <div className="mt-1.5 flex items-center gap-2 text-xs text-[#94A3B8]">
                      <span>{item.timeAgo}</span>
                      {!item.read && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
                          Unread
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {item.type === "follow" && actor && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void toggleFollow(actor.handle);
                    }}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      actor.isFollowing
                        ? "border border-[#E5E7EB] bg-white text-[#0F172A] hover:border-red-200 hover:bg-red-50 hover:text-[#EF4444]"
                        : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                    }`}
                  >
                    {actor.isFollowing ? "Following" : "Follow"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
