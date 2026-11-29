import { NextResponse } from "next/server";
import { readStore, updateStore } from "@/lib/storage";
import type { MarketType, TelegramAlert } from "@/lib/types";
import { isValidMarket } from "@/lib/world-markets";

export async function GET() {
  const store = readStore();
  return NextResponse.json({
    logs: store.telegramLogs,
    chatId: store.settings.telegramChatId,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      symbol?: string;
      market?: MarketType;
      message?: string;
    };

    const message = (body.message ?? "").trim();
    if (!message) {
      return NextResponse.json(
        { error: "Please enter an alert message before publishing." },
        { status: 400 }
      );
    }

    const currentStore = readStore();
    const symbol = (body.symbol ?? "AAPL").toUpperCase();
    const market: MarketType = isValidMarket(body.market)
      ? body.market
      : currentStore.settings.defaultMarket;

    let createdAlert: TelegramAlert | null = null;

    const updated = updateStore((store) => {
      const hasToken =
        Boolean(store.settings.telegramBotToken.trim()) &&
        Boolean(store.settings.telegramChatId.trim());

      createdAlert = {
        id: `TG-${Date.now()}`,
        symbol,
        market,
        message,
        chatId: store.settings.telegramChatId || "@connectln_signals_desk",
        status: hasToken ? "DISPATCHED" : "SIMULATED",
        createdAt: new Date().toISOString(),
      };

      store.telegramLogs.unshift(createdAlert);
      if (store.telegramLogs.length > 25) {
        store.telegramLogs = store.telegramLogs.slice(0, 25);
      }

      store.notifications.unshift({
        id: `NOTIF-${Date.now()}`,
        title: `Telegram Alert Published (${symbol})`,
        detail: message.slice(0, 88),
        type: "telegram",
        createdAt: new Date().toISOString(),
        read: false,
      });
      if (store.notifications.length > 20) {
        store.notifications = store.notifications.slice(0, 20);
      }
    });

    return NextResponse.json({
      ok: true,
      alert: createdAlert,
      logs: updated.telegramLogs,
      notifications: updated.notifications,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to dispatch Telegram alert." },
      { status: 500 }
    );
  }
}
