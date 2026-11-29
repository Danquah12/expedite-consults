import { NextResponse } from "next/server";
import { readStore, updateStore } from "@/lib/storage";
import type { AppSettings, DataFeedProvider } from "@/lib/types";
import { isValidBaseCurrency, isValidMarket } from "@/lib/world-markets";

const VALID_PROVIDERS: DataFeedProvider[] = [
  "yahoo",
  "simulated",
  "twelvedata",
  "finnhub",
  "alphavantage",
];

export async function GET() {
  const store = readStore();
  return NextResponse.json({
    settings: store.settings,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<AppSettings> & {
      markNotificationsRead?: boolean;
    };

    const updated = updateStore((store) => {
      if (body.markNotificationsRead) {
        store.notifications = store.notifications.map((n) => ({
          ...n,
          read: true,
        }));
      }

      if (typeof body.telegramBotToken === "string") {
        store.settings.telegramBotToken = body.telegramBotToken.trim();
      }
      if (typeof body.telegramChatId === "string") {
        store.settings.telegramChatId = body.telegramChatId.trim();
      }
      if (isValidMarket(body.defaultMarket)) {
        store.settings.defaultMarket = body.defaultMarket;
      }
      if (isValidBaseCurrency(body.baseCurrency)) {
        store.settings.baseCurrency = body.baseCurrency;
      }
      if (
        typeof body.dataFeedProvider === "string" &&
        VALID_PROVIDERS.includes(body.dataFeedProvider as DataFeedProvider)
      ) {
        store.settings.dataFeedProvider = body.dataFeedProvider;
      }
      if (typeof body.marketApiKey === "string") {
        store.settings.marketApiKey = body.marketApiKey.trim();
      }
      if (
        typeof body.rsiOversold === "number" &&
        Number.isFinite(body.rsiOversold)
      ) {
        store.settings.rsiOversold = Math.max(
          10,
          Math.min(45, body.rsiOversold)
        );
      }
      if (
        typeof body.rsiOverbought === "number" &&
        Number.isFinite(body.rsiOverbought)
      ) {
        store.settings.rsiOverbought = Math.max(
          55,
          Math.min(90, body.rsiOverbought)
        );
      }
      if (
        typeof body.riskPerTradePct === "number" &&
        Number.isFinite(body.riskPerTradePct)
      ) {
        store.settings.riskPerTradePct = Math.max(
          0.25,
          Math.min(10, body.riskPerTradePct)
        );
      }
      if (
        typeof body.confidenceThreshold === "number" &&
        Number.isFinite(body.confidenceThreshold)
      ) {
        store.settings.confidenceThreshold = Math.max(
          50,
          Math.min(95, body.confidenceThreshold)
        );
      }
      if (typeof body.autoSyncEnabled === "boolean") {
        store.settings.autoSyncEnabled = body.autoSyncEnabled;
      }
    });

    return NextResponse.json({
      ok: true,
      settings: updated.settings,
      notifications: updated.notifications,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save settings." },
      { status: 500 }
    );
  }
}
