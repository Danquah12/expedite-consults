import { NextRequest, NextResponse } from "next/server";
import {
  getUnreadNotificationCount,
  readStore,
  writeStore,
} from "@/lib/storage";

export async function GET() {
  const store = readStore();
  return NextResponse.json({
    notifications: store.notifications,
    unreadCount: getUnreadNotificationCount(store),
    users: store.users,
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      markAllRead?: boolean;
      notificationId?: string;
    };
    const store = readStore();

    if (body.markAllRead) {
      store.notifications = store.notifications.map((item) => ({
        ...item,
        read: true,
      }));
    } else if (body.notificationId) {
      store.notifications = store.notifications.map((item) =>
        item.id === body.notificationId ? { ...item, read: true } : item
      );
    }

    writeStore(store);

    return NextResponse.json({
      notifications: store.notifications,
      unreadCount: getUnreadNotificationCount(store),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update notifications." },
      { status: 400 }
    );
  }
}
