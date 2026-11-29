import React from "react";
import { readStore } from "@/lib/storage";
import { BlogClient } from "@/components/BlogClient";

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const store = await readStore();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
          THE CONNECTLN JOURNAL
        </span>
        <h1 className="mt-2 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
          Wedding Guides &amp; Insights
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Expert destination insights, transparent venue tax &amp; room-block planning, and the architecture behind our zero-overlap Redlock calendar.
        </p>
      </div>

      <BlogClient posts={store.blogPosts} />
    </div>
  );
}
