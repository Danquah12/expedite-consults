"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Link2,
  Mail,
  MapPin,
} from "lucide-react";
import { useConnectLn } from "./ConnectLnContext";
import { PostMediaArtwork, UserAvatar, VerifiedBadge } from "./ConnectLnArtwork";
import { PostCard } from "./PostCard";

type ProfileTab = "Posts" | "Replies" | "Media" | "Likes";

function formatCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return String(count);
}

export function ProfileView({ handle }: { handle: string }) {
  const {
    users,
    posts,
    currentUserHandle,
    toggleFollow,
    openDockThread,
  } = useConnectLn();

  const [activeTab, setActiveTab] = useState<ProfileTab>("Posts");

  const profile = users[handle];
  const isMe = handle === currentUserHandle;

  const userPosts = useMemo(
    () => posts.filter((p) => p.authorHandle === handle),
    [posts, handle]
  );

  const userMediaPosts = useMemo(
    () => userPosts.filter((p) => Boolean(p.media)),
    [userPosts]
  );

  const userLikedPosts = useMemo(() => {
    if (isMe) return posts.filter((p) => p.liked);
    return posts.filter((p) => p.authorHandle === handle && p.likesCount > 500);
  }, [posts, isMe, handle]);

  const userReplies = useMemo(() => {
    const collected: {
      id: string;
      replyText: string;
      timeAgo: string;
      parentPostId: string;
      parentAuthorHandle: string;
      parentContent: string;
    }[] = [];
    for (const post of posts) {
      for (const reply of post.replies) {
        if (reply.authorHandle === handle) {
          collected.push({
            id: reply.id,
            replyText: reply.content,
            timeAgo: reply.timeAgo,
            parentPostId: post.id,
            parentAuthorHandle: post.authorHandle,
            parentContent: post.content,
          });
        }
      }
    }
    return collected;
  }, [posts, handle]);

  if (!profile) {
    return (
      <div className="px-6 py-16 text-center">
        <p className="text-lg font-bold text-[#0F172A]">Account not found</p>
        <p className="mt-1 text-sm text-[#64748B]">
          No ConnectLn Social user exists with @{handle}.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-full bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Sticky Top Bar */}
      <div className="sticky top-0 z-20 flex items-center gap-4 border-b border-[#E5E7EB] bg-white/95 px-4 py-3 backdrop-blur">
        <Link
          href="/"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#0F172A] transition hover:bg-[#F8FAFC]"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-base font-extrabold text-[#0F172A]">
              {profile.name}
            </h1>
            {profile.verified && <VerifiedBadge size={15} />}
          </div>
          <p className="text-xs text-[#64748B]">{userPosts.length} posts</p>
        </div>
      </div>

      {/* Cover Banner */}
      <div className="h-40 bg-gradient-to-r from-[#DBEAFE] via-[#EFF6FF] to-[#E0E7FF] border-b border-[#E5E7EB] relative overflow-hidden">
        <svg
          className="absolute inset-0 h-full w-full opacity-40"
          viewBox="0 0 640 160"
          preserveAspectRatio="none"
        >
          <circle cx="520" cy="40" r="95" fill="#2563EB" opacity="0.16" />
          <circle cx="140" cy="140" r="110" fill="#EF4444" opacity="0.1" />
        </svg>
      </div>

      {/* Profile Header Details */}
      <div className="px-4 pb-4">
        <div className="flex items-end justify-between -mt-12 mb-3 relative z-10">
          <div className="rounded-full border-4 border-white bg-white shadow-sm">
            <UserAvatar
              variant={profile.avatarVariant}
              name={profile.name}
              size={88}
            />
          </div>

          <div className="flex items-center gap-2 pb-1">
            {isMe ? (
              <Link
                href="/settings"
                className="rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 text-xs font-bold text-[#0F172A] transition hover:bg-[#F8FAFC]"
              >
                Edit profile
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openDockThread(profile.handle)}
                  aria-label={`Message ${profile.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#0F172A] transition hover:bg-[#F8FAFC]"
                >
                  <Mail className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void toggleFollow(profile.handle)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    profile.isFollowing
                      ? "border border-[#E5E7EB] bg-white text-[#0F172A] hover:border-red-200 hover:bg-red-50 hover:text-[#EF4444]"
                      : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                  }`}
                >
                  {profile.isFollowing ? "Following" : "Follow"}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <h2 className="text-xl font-extrabold text-[#0F172A]">
            {profile.name}
          </h2>
          {profile.verified && <VerifiedBadge size={18} />}
        </div>
        <p className="text-sm text-[#64748B]">@{profile.handle}</p>

        <p className="mt-3 text-sm leading-relaxed text-[#0F172A]">
          {profile.bio}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#64748B]">
          {profile.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {profile.location}
            </span>
          )}
          {profile.website && (
            <span className="inline-flex items-center gap-1 font-medium text-[#2563EB]">
              <Link2 className="h-3.5 w-3.5" />
              {profile.website}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Joined {profile.joined}
          </span>
        </div>

        <div className="mt-3.5 flex items-center gap-5 text-sm">
          <span>
            <strong className="font-bold text-[#0F172A]">
              {profile.followingCount}
            </strong>{" "}
            <span className="text-[#64748B]">Following</span>
          </span>
          <span>
            <strong className="font-bold text-[#0F172A]">
              {formatCount(profile.followersCount)}
            </strong>{" "}
            <span className="text-[#64748B]">Followers</span>
          </span>
        </div>
      </div>

      {/* Tabs: Posts, Replies, Media, Likes */}
      <div className="grid grid-cols-4 border-y border-[#E5E7EB]">
        {(["Posts", "Replies", "Media", "Likes"] as ProfileTab[]).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className="relative py-3 text-center text-sm font-bold transition hover:bg-[#F8FAFC]"
            >
              <span className={active ? "text-[#0F172A]" : "text-[#64748B]"}>
                {tab}
              </span>
              {active && (
                <span className="absolute bottom-0 left-1/2 h-[3px] w-12 -translate-x-1/2 rounded-full bg-[#2563EB]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      {activeTab === "Posts" && (
        <div>
          {userPosts.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-[#64748B]">
              No posts published yet.
            </p>
          ) : (
            userPosts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </div>
      )}

      {activeTab === "Replies" && (
        <div className="divide-y divide-[#E5E7EB]">
          {userReplies.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-[#64748B]">
              No replies yet.
            </p>
          ) : (
            userReplies.map((item) => (
              <div key={item.id} className="px-4 py-4">
                <p className="text-xs text-[#64748B]">
                  Replying to{" "}
                  <Link
                    href={`/profile/${item.parentAuthorHandle}`}
                    className="font-semibold text-[#2563EB] hover:underline"
                  >
                    @{item.parentAuthorHandle}
                  </Link>{" "}
                  · {item.timeAgo}
                </p>
                <p className="mt-1.5 text-sm font-medium text-[#0F172A]">
                  {item.replyText}
                </p>
                <p className="mt-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-xs text-[#64748B] line-clamp-2">
                  {item.parentContent}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "Media" && (
        <div className="p-4">
          {userMediaPosts.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748B]">
              No media shared yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {userMediaPosts.map((post) => (
                <div
                  key={post.id}
                  className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC]"
                >
                  {post.media && <PostMediaArtwork kind={post.media} />}
                  <p className="p-3 text-xs text-[#475569] line-clamp-2">
                    {post.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "Likes" && (
        <div>
          {userLikedPosts.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-[#64748B]">
              No liked posts yet.
            </p>
          ) : (
            userLikedPosts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </div>
      )}
    </div>
  );
}
