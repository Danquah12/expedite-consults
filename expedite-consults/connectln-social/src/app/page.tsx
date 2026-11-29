"use client";

import React, { useMemo, useState } from "react";
import { useConnectLn } from "@/components/ConnectLnContext";
import { PostComposer } from "@/components/PostComposer";
import { PostCard } from "@/components/PostCard";

export default function HomePage() {
  const { posts, users, currentUserHandle, ready } = useConnectLn();
  const [feedTab, setFeedTab] = useState<"for-you" | "following">("for-you");

  const visiblePosts = useMemo(() => {
    if (feedTab === "for-you") return posts;
    return posts.filter((post) => {
      if (post.authorHandle === currentUserHandle) return true;
      return Boolean(users[post.authorHandle]?.isFollowing);
    });
  }, [feedTab, posts, users, currentUserHandle]);

  return (
    <div>
      {/* Sticky Top Feed Tabs */}
      <div className="sticky top-0 z-20 grid grid-cols-2 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <button
          type="button"
          onClick={() => setFeedTab("for-you")}
          className="relative py-3.5 text-center text-sm font-bold transition hover:bg-[#F8FAFC]"
        >
          <span
            className={
              feedTab === "for-you" ? "text-[#0F172A]" : "text-[#64748B]"
            }
          >
            For You
          </span>
          {feedTab === "for-you" && (
            <span className="absolute bottom-0 left-1/2 h-[3px] w-16 -translate-x-1/2 rounded-full bg-[#2563EB]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setFeedTab("following")}
          className="relative py-3.5 text-center text-sm font-bold transition hover:bg-[#F8FAFC]"
        >
          <span
            className={
              feedTab === "following" ? "text-[#0F172A]" : "text-[#64748B]"
            }
          >
            Following
          </span>
          {feedTab === "following" && (
            <span className="absolute bottom-0 left-1/2 h-[3px] w-16 -translate-x-1/2 rounded-full bg-[#2563EB]" />
          )}
        </button>
      </div>

      {/* Inline Create Post Composer */}
      <div className="border-b border-[#E5E7EB]">
        <PostComposer />
      </div>

      {/* Feed List */}
      {!ready ? (
        <div className="space-y-4 p-5">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC]"
            />
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-base font-bold text-[#0F172A]">
            Your Following feed is quiet
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            Follow creators in the sidebar or Discover tab to see their latest
            posts here.
          </p>
        </div>
      ) : (
        <div>
          {visiblePosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
