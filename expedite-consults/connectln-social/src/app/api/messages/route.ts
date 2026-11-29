import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/storage";

export async function GET() {
  const store = readStore();
  return NextResponse.json({
    threads: store.threads,
    users: store.users,
    currentUserHandle: store.currentUserHandle,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "send" | "markRead";
      participantHandle: string;
      text?: string;
    };

    const store = readStore();
    const participantHandle = body.participantHandle;
    if (!participantHandle || !store.users[participantHandle]) {
      return NextResponse.json(
        { error: "Recipient not found." },
        { status: 404 }
      );
    }

    let thread = store.threads.find(
      (t) => t.participantHandle === participantHandle
    );

    if (body.action === "markRead") {
      if (thread) {
        thread.unread = false;
        writeStore(store);
      }
      return NextResponse.json({ threads: store.threads });
    }

    const messageText = (body.text ?? "").trim();
    if (!messageText) {
      return NextResponse.json(
        { error: "Message text cannot be empty." },
        { status: 400 }
      );
    }

    if (!thread) {
      thread = {
        id: `thread-${participantHandle}`,
        participantHandle,
        lastMessageTime: "Just now",
        unread: false,
        messages: [],
      };
      store.threads.unshift(thread);
    }

    thread.messages.push({
      id: `msg-${Date.now()}`,
      senderHandle: store.currentUserHandle,
      text: messageText,
      timeAgo: "Just now",
      createdAt: new Date().toISOString(),
    });
    thread.lastMessageTime = "Just now";
    thread.unread = false;

    // Move active thread to top of DM list
    store.threads = [
      thread,
      ...store.threads.filter((t) => t.id !== thread!.id),
    ];

    writeStore(store);

    return NextResponse.json({
      thread,
      threads: store.threads,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to send message." },
      { status: 400 }
    );
  }
}
