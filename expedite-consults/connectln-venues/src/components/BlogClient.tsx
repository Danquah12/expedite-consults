"use client";

import React, { useState } from "react";
import { BookOpen, Clock, User, X, ArrowRight } from "lucide-react";
import type { BlogPost } from "@/lib/types";

export function BlogClient({ posts }: { posts: BlogPost[] }) {
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  return (
    <>
      <div className="grid gap-7 md:grid-cols-3">
        {posts.map((post) => (
          <article
            key={post.id}
            className="flex flex-col justify-between rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-6 transition hover:border-[#F5A623]/60"
          >
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="rounded-full bg-[#F5A623]/15 px-3 py-1 font-bold text-[#F5A623]">
                  {post.category}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Clock className="h-3 w-3" />
                  {post.readTime}
                </span>
              </div>

              <h2 className="mt-4 font-serif-luxury text-2xl font-bold leading-snug text-white">
                {post.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {post.excerpt}
              </p>
            </div>

            <div className="mt-6 border-t border-[#1E2A4A] pt-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-[#F5A623]" />
                  {post.author.split(",")[0]}
                </span>
                <span>{post.publishedAt}</span>
              </div>

              <button
                type="button"
                onClick={() => setActivePost(post)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#F5A623] hover:text-[#FDE68A]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Read Editorial
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {activePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-6 sm:p-8 shadow-2xl">
            <button
              type="button"
              onClick={() => setActivePost(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-[#1E2A4A] hover:text-white"
              aria-label="Close article"
            >
              <X className="h-5 w-5" />
            </button>

            <span className="rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-bold text-[#F5A623]">
              {activePost.category}
            </span>
            <h2 className="mt-3 font-serif-luxury text-3xl font-bold text-white">
              {activePost.title}
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              {activePost.author} · {activePost.publishedAt} · {activePost.readTime}
            </p>

            <div className="mt-6 space-y-4 border-t border-[#1E2A4A] pt-5 text-sm leading-relaxed text-slate-200">
              {activePost.content.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
