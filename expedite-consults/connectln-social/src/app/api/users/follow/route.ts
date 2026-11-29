import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/storage";
import type { AppSettings } from "@/lib/types";

export async function GET() {
  const store = readStore();
  return NextResponse.json({
    users: store.users,
    currentUserHandle: store.currentUserHandle,
    settings: store.settings,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "toggleFollow" | "updateProfile" | "updateSettings";
      handle?: string;
      name?: string;
      bio?: string;
      location?: string;
      website?: string;
      settings?: Partial<AppSettings>;
    };

    const store = readStore();
    const action = body.action ?? "toggleFollow";

    if (action === "updateProfile") {
      const me = store.users[store.currentUserHandle];
      if (body.name !== undefined && body.name.trim()) {
        me.name = body.name.trim();
      }
      if (body.bio !== undefined) {
        me.bio = body.bio.trim();
      }
      if (body.location !== undefined) {
        me.location = body.location.trim();
      }
      if (body.website !== undefined) {
        me.website = body.website.trim();
      }
      writeStore(store);
      return NextResponse.json({
        users: store.users,
        currentUser: me,
      });
    }

    if (action === "updateSettings" && body.settings) {
      store.settings = {
        ...store.settings,
        ...body.settings,
      };
      writeStore(store);
      return NextResponse.json({
        settings: store.settings,
      });
    }

    const handle = body.handle;
    if (!handle || !store.users[handle] || handle === store.currentUserHandle) {
      return NextResponse.json(
        { error: "Target user not found." },
        { status: 404 }
      );
    }

    const target = store.users[handle];
    const me = store.users[store.currentUserHandle];

    target.isFollowing = !target.isFollowing;
    target.followersCount = Math.max(
      0,
      target.followersCount + (target.isFollowing ? 1 : -1)
    );
    me.followingCount = Math.max(
      0,
      me.followingCount + (target.isFollowing ? 1 : -1)
    );

    writeStore(store);

    return NextResponse.json({
      user: target,
      users: store.users,
      currentUser: me,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update user state." },
      { status: 400 }
    );
  }
}
