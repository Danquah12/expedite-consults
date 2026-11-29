"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, TrendingUp, X } from "lucide-react";
import { useConnectLn } from "@/components/ConnectLnContext";
import { PostCard } from "@/components/PostCard";
import { UserAvatar, VerifiedBadge } from "@/components/ConnectLnArtwork";

function DiscoverContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const initialTag = searchParams.get("tag") ?? "";

  const {
    posts,
    users,
    currentUserHandle,
    trendingTopics,
    toggleFollow,
  } = useConnectLn();

  const [query, setQuery] = useState(initialQ);
  const [selectedTag, setSelectedTag] = useState(initialTag);

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
    setSelectedTag(searchParams.get("tag") ?? "");
  }, [searchParams]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tag = selectedTag.trim().toLowerCase();
    return posts.filter((post) => {
      const author = users[post.authorHandle];
      const matchesTag =
        !tag ||
        post.tags.some((t) => t.toLowerCase().includes(tag)) ||
        post.content.toLowerCase().includes(tag);
      const matchesQ =
        !q ||
        post.content.toLowerCase().includes(q) ||
        post.authorHandle.toLowerCase().includes(q) ||
        (author?.name ?? "").toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesQ;
    });
  }, [posts, users, query, selectedTag]);

  const creatorList = useMemo(
    () =>
      Object.values(users).filter((u) => u.handle !== currentUserHandle),
    [users, currentUserHandle]
  );

  return (
    <div>
      {/* Sticky Search Header */}
      <div className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 px-4 py-3.5 backdrop-blur">
        <h1 className="mb-3 text-xl font-extrabold tracking-tight text-[#0F172A]">
          Discover
        </h1>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts, topics, or creators..."
            className="w-full rounded-full border border-[#E5E7EB] bg-[#F8FAFC] py-2.5 pl-10 pr-9 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
          {(query || selectedTag) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedTag("");
              }}
              aria-label="Clear search filters"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64748B] hover:bg-[#E2E8F0]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Topic Filter Pills */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedTag("")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !selectedTag
                ? "bg-[#2563EB] text-white"
                : "border border-[#E5E7EB] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]"
            }`}
          >
            All Topics
          </button>
          {trendingTopics.map((trend) => {
            const active =
              selectedTag.toLowerCase() === trend.topic.toLowerCase();
            return (
              <button
                key={trend.id}
                type="button"
                onClick={() =>
                  setSelectedTag(active ? "" : trend.topic)
                }
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#2563EB] text-white"
                    : "border border-[#E5E7EB] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]"
                }`}
              >
                {trend.topic}
              </button>
            );
          })}
        </div>
      </div>

      {/* Trending Spotlight Grid */}
      <section className="border-b border-[#E5E7EB] bg-[#F8FAFC]/60 p-4">
        <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#64748B]">
          <TrendingUp className="h-3.5 w-3.5 text-[#2563EB]" />
          Trending Now
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {trendingTopics.map((trend) => (
            <button
              key={trend.id}
              type="button"
              onClick={() => setSelectedTag(trend.topic)}
              className={`rounded-2xl border p-3 text-left transition ${
                selectedTag.toLowerCase() === trend.topic.toLowerCase()
                  ? "border-[#2563EB] bg-[#EFF6FF]"
                  : "border-[#E5E7EB] bg-white hover:border-slate-300"
              }`}
            >
              <p className="text-[11px] font-medium text-[#64748B]">
                {trend.category}
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                {trend.topic}
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {trend.postsLabel}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Creators to Follow */}
      <section className="border-b border-[#E5E7EB] p-4">
        <h2 className="mb-3 text-sm font-bold text-[#0F172A]">
          Featured Creators
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {creatorList.slice(0, 4).map((person) => (
            <div
              key={person.handle}
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-3"
            >
              <Link
                href={`/profile/${person.handle}`}
                className="flex min-w-0 items-center gap-2.5"
              >
                <UserAvatar
                  variant={person.avatarVariant}
                  name={person.name}
                  size={38}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-sm font-bold text-[#0F172A]">
                    <span className="truncate">{person.name}</span>
                    {person.verified && <VerifiedBadge size={13} />}
                  </div>
                  <p className="truncate text-xs text-[#64748B]">
                    @{person.handle}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => void toggleFollow(person.handle)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  person.isFollowing
                    ? "border border-[#E5E7EB] bg-white text-[#0F172A]"
                    : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                }`}
              >
                {person.isFollowing ? "Following" : "Follow"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Matching Posts */}
      <div>
        <div className="border-b border-[#E5E7EB] px-4 py-2.5 text-xs font-bold text-[#64748B]">
          {filteredPosts.length}{" "}
          {filteredPosts.length === 1 ? "post" : "posts"} found
        </div>
        {filteredPosts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-bold text-[#0F172A]">
              No matching posts
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try clearing your filter or searching for #Innovation or #UXDesign.
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-[#64748B]">Loading Discover...</div>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}
