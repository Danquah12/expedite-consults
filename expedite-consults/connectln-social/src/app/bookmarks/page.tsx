"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useConnectLn } from "@/components/ConnectLnContext";
import { PostCard } from "@/components/PostCard";

export default function BookmarksPage() {
  const { posts, currentUser } = useConnectLn();

  const bookmarkedPosts = useMemo(
    () => posts.filter((p) => p.bookmarked),
    [posts]
  );

  return (
    <div>
      <div className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 px-4 py-4 backdrop-blur">
        <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
          Bookmarks
        </h1>
        <p className="text-xs text-[#64748B]">
          @{currentUser?.handle ?? "alexmorgan"} · {bookmarkedPosts.length} saved{" "}
          {bookmarkedPosts.length === 1 ? "post" : "posts"}
        </p>
      </div>

      {bookmarkedPosts.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
            <Bookmark className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-[#0F172A]">
            Save posts for later
          </p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-[#64748B]">
            Tap the bookmark icon on any post in your feed to quickly reference
            threads and media here.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-full bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Browse Home Feed
          </Link>
        </div>
      ) : (
        <div>
          {bookmarkedPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
