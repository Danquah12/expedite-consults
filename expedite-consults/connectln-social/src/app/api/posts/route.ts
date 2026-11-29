import { NextRequest, NextResponse } from "next/server";
import {
  getUnreadNotificationCount,
  readStore,
  writeStore,
} from "@/lib/storage";
import type { CardAttachment, MediaKind, Post } from "@/lib/types";

export async function GET(req: NextRequest) {
  const store = readStore();
  const { searchParams } = new URL(req.url);
  const tab = searchParams.get("tab");
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const tag = searchParams.get("tag")?.trim().toLowerCase() ?? "";
  const bookmarked = searchParams.get("bookmarked") === "true";
  const handle = searchParams.get("handle")?.trim().toLowerCase() ?? "";

  let posts = [...store.posts];

  if (tab === "following") {
    posts = posts.filter((p) => {
      if (p.authorHandle === store.currentUserHandle) return true;
      const author = store.users[p.authorHandle];
      return Boolean(author?.isFollowing);
    });
  }

  if (bookmarked) {
    posts = posts.filter((p) => p.bookmarked);
  }

  if (handle) {
    posts = posts.filter((p) => p.authorHandle.toLowerCase() === handle);
  }

  if (tag) {
    posts = posts.filter(
      (p) =>
        p.tags.some((t) => t.toLowerCase().includes(tag)) ||
        p.content.toLowerCase().includes(tag)
    );
  }

  if (q) {
    posts = posts.filter((p) => {
      const author = store.users[p.authorHandle];
      const authorText = `${author?.name ?? ""} @${p.authorHandle}`.toLowerCase();
      return (
        p.content.toLowerCase().includes(q) ||
        authorText.includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }

  return NextResponse.json({
    posts,
    users: store.users,
    currentUserHandle: store.currentUserHandle,
    unreadCount: getUnreadNotificationCount(store),
    trendingTopics: store.trendingTopics,
    settings: store.settings,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "create" | "like" | "repost" | "bookmark" | "reply";
      content?: string;
      media?: MediaKind;
      cardAttachment?: CardAttachment;
      postId?: string;
      replyContent?: string;
    };

    const store = readStore();
    const action = body.action ?? "create";

    if (action === "create") {
      const text = (body.content ?? "").trim();
      if (!text) {
        return NextResponse.json(
          { error: "Post content cannot be empty." },
          { status: 400 }
        );
      }

      const extractedTags = Array.from(
        new Set(text.match(/#[A-Za-z0-9_]+/g) ?? [])
      );
      if (text.toLowerCase().includes("digital nomad")) {
        extractedTags.push("Digital Nomad");
      }

      const newPost: Post = {
        id: `post-${Date.now()}`,
        authorHandle: store.currentUserHandle,
        content: text,
        timeAgo: "Just now",
        createdAt: new Date().toISOString(),
        media: body.media,
        cardAttachment:
          body.cardAttachment && body.cardAttachment.imageUrl
            ? body.cardAttachment
            : undefined,
        repliesCount: 0,
        repostsCount: 0,
        likesCount: 0,
        liked: false,
        reposted: false,
        bookmarked: false,
        tags: extractedTags,
        replies: [],
      };

      store.posts.unshift(newPost);
      writeStore(store);

      return NextResponse.json({
        post: newPost,
        posts: store.posts,
      });
    }

    const target = store.posts.find((p) => p.id === body.postId);
    if (!target) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    if (action === "like") {
      target.liked = !target.liked;
      target.likesCount = Math.max(
        0,
        target.likesCount + (target.liked ? 1 : -1)
      );
    } else if (action === "repost") {
      target.reposted = !target.reposted;
      target.repostsCount = Math.max(
        0,
        target.repostsCount + (target.reposted ? 1 : -1)
      );
    } else if (action === "bookmark") {
      target.bookmarked = !target.bookmarked;
    } else if (action === "reply") {
      const replyText = (body.replyContent ?? "").trim();
      if (!replyText) {
        return NextResponse.json(
          { error: "Reply content cannot be empty." },
          { status: 400 }
        );
      }
      const me = store.users[store.currentUserHandle];
      target.replies.push({
        id: `reply-${Date.now()}`,
        authorHandle: me.handle,
        authorName: me.name,
        authorVerified: me.verified,
        content: replyText,
        timeAgo: "Just now",
        createdAt: new Date().toISOString(),
      });
      target.repliesCount += 1;
    }

    writeStore(store);

    return NextResponse.json({
      post: target,
      posts: store.posts,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process post action." },
      { status: 400 }
    );
  }
}
