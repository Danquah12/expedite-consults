"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Cpu,
  Globe,
  LogOut,
  Menu,
  Radar,
  RefreshCw,
  Send,
  Settings,
  Terminal,
  X,
} from "lucide-react";
import type {
  AIForecast,
  AppSettings,
  BaseCurrencyCode,
  CurrencyCode,
  DashboardTab,
  DataSourceMode,
  GlobalNetWorthSummary,
  IndicatorPoint,
  MarketType,
  NotificationItem,
  SessionUser,
  TelegramAlert,
  Timeframe,
  WatchlistSummary,
} from "@/lib/types";
import {
  formatPrice,
  getMarketSessionStatus,
  getPriceDecimals,
  MARKET_CONFIGS,
  MARKET_LIST,
} from "@/lib/world-markets";
import { BacktesterTab } from "./BacktesterTab";
import { CandlestickChart } from "./CandlestickChart";
import { PortfolioTab, type PortfolioData } from "./PortfolioTab";
import { ScannerTab } from "./ScannerTab";
import { SettingsTab } from "./SettingsTab";

export interface InitialDashboardData {
  user: SessionUser;
  market: MarketType;
  timeframe: Timeframe;
  activeSymbol: string;
  activeName: string;
  activeExchange: string;
  activeSector: string;
  activeCurrency: CurrencyCode;
  dataSource: DataSourceMode;
  providerLabel?: string;
  syncedAt?: string | null;
  fxSource?: "LIVE_API" | "FALLBACK";
  price: number;
  change: number;
  changePct: number;
  candles: IndicatorPoint[];
  forecast: AIForecast;
  watchlist: WatchlistSummary[];
  scanner: WatchlistSummary[];
  portfolio: PortfolioData;
  globalSummary: GlobalNetWorthSummary;
  telegramLogs: TelegramAlert[];
  settings: AppSettings;
  notifications: NotificationItem[];
}

const SESSION_BADGE_DESKS: Array<{ market: MarketType; city: string }> = [
  { market: "US", city: "NY" },
  { market: "EU", city: "EU/LDN" },
  { market: "APAC", city: "TYO" },
  { market: "FX", city: "FX" },
  { market: "CRYPTO", city: "24/7" },
];

export function DashboardClient({
  initial,
}: {
  initial: InitialDashboardData;
}) {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<DashboardTab>("terminal");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [market, setMarket] = useState<MarketType>(initial.market);
  const [timeframe, setTimeframe] = useState<Timeframe>(initial.timeframe);
  const [activeSymbol, setActiveSymbol] = useState(initial.activeSymbol);
  const [activeName, setActiveName] = useState(initial.activeName);
  const [activeExchange, setActiveExchange] = useState(initial.activeExchange);
  const [activeCurrency, setActiveCurrency] = useState<CurrencyCode>(
    initial.activeCurrency
  );
  const [dataSource, setDataSource] = useState<DataSourceMode>(
    initial.dataSource
  );
  const [providerLabel, setProviderLabel] = useState<string>(
    initial.providerLabel ??
      (initial.dataSource === "LIVE_API" ? "Yahoo Finance" : "Simulated Quant Engine")
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    initial.syncedAt ?? null
  );
  const [fxSource, setFxSource] = useState<"LIVE_API" | "FALLBACK">(
    initial.fxSource ?? "LIVE_API"
  );
  const [scannerRefreshing, setScannerRefreshing] = useState(false);
  const [price, setPrice] = useState(initial.price);
  const [change, setChange] = useState(initial.change);
  const [changePct, setChangePct] = useState(initial.changePct);
  const [candles, setCandles] = useState<IndicatorPoint[]>(initial.candles);
  const [forecast, setForecast] = useState<AIForecast>(initial.forecast);
  const [watchlist, setWatchlist] = useState<WatchlistSummary[]>(
    initial.watchlist
  );
  const [scanner, setScanner] = useState<WatchlistSummary[]>(initial.scanner);
  const [portfolio, setPortfolio] = useState<PortfolioData>(initial.portfolio);
  const [globalSummary, setGlobalSummary] = useState<GlobalNetWorthSummary>(
    initial.globalSummary
  );
  const [baseCurrency, setBaseCurrency] = useState<BaseCurrencyCode>(
    initial.settings.baseCurrency
  );
  const [telegramLogs, setTelegramLogs] = useState<TelegramAlert[]>(
    initial.telegramLogs
  );
  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    initial.notifications
  );

  const [marketMenuOpen, setMarketMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [chartLoading, setChartLoading] = useState(false);

  const [alertMessage, setAlertMessage] = useState("");
  const [dispatching, setDispatching] = useState(false);
  const [dispatchFeedback, setDispatchFeedback] = useState<string | null>(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const activeMarketConfig = MARKET_CONFIGS[market];
  const activeSessionStatus = getMarketSessionStatus(market);

  async function fetchMarketState(params: {
    nextMarket: MarketType;
    nextSymbol?: string;
    nextTimeframe: Timeframe;
    nextBaseCurrency?: BaseCurrencyCode;
  }) {
    setChartLoading(true);
    try {
      const qs = new URLSearchParams({
        market: params.nextMarket,
        timeframe: params.nextTimeframe,
      });
      if (params.nextSymbol) {
        qs.set("symbol", params.nextSymbol);
      }
      const resolvedBase = params.nextBaseCurrency ?? baseCurrency;

      const [mktRes, portRes] = await Promise.all([
        fetch(`/api/market?${qs.toString()}`),
        fetch(
          `/api/portfolio?market=${params.nextMarket}&baseCurrency=${resolvedBase}`
        ),
      ]);

      if (mktRes.ok) {
        const data = (await mktRes.json()) as {
          market: MarketType;
          timeframe: Timeframe;
          activeSymbol: string;
          activeName: string;
          activeExchange: string;
          activeCurrency: CurrencyCode;
          dataSource: DataSourceMode;
          providerLabel?: string;
          syncedAt?: string | null;
          price: number;
          change: number;
          changePct: number;
          candles: IndicatorPoint[];
          forecast: AIForecast;
          watchlist: WatchlistSummary[];
          scanner: WatchlistSummary[];
          notifications: NotificationItem[];
          telegramLogs: TelegramAlert[];
        };
        setMarket(data.market);
        setTimeframe(data.timeframe);
        setActiveSymbol(data.activeSymbol);
        setActiveName(data.activeName);
        setActiveExchange(data.activeExchange);
        setActiveCurrency(data.activeCurrency);
        setDataSource(data.dataSource);
        if (data.providerLabel) setProviderLabel(data.providerLabel);
        if (data.syncedAt !== undefined) setLastSyncedAt(data.syncedAt);
        setPrice(data.price);
        setChange(data.change);
        setChangePct(data.changePct);
        setCandles(data.candles);
        setForecast(data.forecast);
        setWatchlist(data.watchlist);
        setScanner(data.scanner);
        setNotifications(data.notifications);
        setTelegramLogs(data.telegramLogs);
      }

      if (portRes.ok) {
        const portData = (await portRes.json()) as PortfolioData & {
          fxSource?: "LIVE_API" | "FALLBACK";
        };
        setPortfolio(portData);
        if (portData.fxSource) setFxSource(portData.fxSource);
        if (portData.globalSummary) {
          setGlobalSummary(portData.globalSummary);
        }
      }
    } finally {
      setChartLoading(false);
    }
  }

  async function handleBaseCurrencyChange(nextBase: BaseCurrencyCode) {
    setBaseCurrency(nextBase);
    const res = await fetch(
      `/api/portfolio?market=${market}&baseCurrency=${nextBase}`
    );
    if (res.ok) {
      const data = (await res.json()) as PortfolioData;
      setPortfolio(data);
      if (data.globalSummary) {
        setGlobalSummary(data.globalSummary);
      }
    }
  }

  const handleSyncLiveData = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/market/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          market,
          symbol: activeSymbol,
          timeframe,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          activeSymbol: string;
          activeName: string;
          activeExchange: string;
          activeCurrency: CurrencyCode;
          dataSource: DataSourceMode;
          providerLabel?: string;
          syncedAt?: string | null;
          price: number;
          change: number;
          changePct: number;
          candles: IndicatorPoint[];
          forecast: AIForecast;
          watchlist: WatchlistSummary[];
          scanner: WatchlistSummary[];
          notifications: NotificationItem[];
        };
        setActiveSymbol(data.activeSymbol);
        setActiveName(data.activeName);
        setActiveExchange(data.activeExchange);
        setActiveCurrency(data.activeCurrency);
        setDataSource(data.dataSource);
        if (data.providerLabel) setProviderLabel(data.providerLabel);
        if (data.syncedAt !== undefined) setLastSyncedAt(data.syncedAt);
        setPrice(data.price);
        setChange(data.change);
        setChangePct(data.changePct);
        setCandles(data.candles);
        setForecast(data.forecast);
        setWatchlist(data.watchlist);
        setScanner(data.scanner);
        setNotifications(data.notifications);

        const portRes = await fetch(
          `/api/portfolio?market=${market}&baseCurrency=${baseCurrency}`
        );
        if (portRes.ok) {
          const portData = (await portRes.json()) as PortfolioData & {
            fxSource?: "LIVE_API" | "FALLBACK";
          };
          setPortfolio(portData);
          if (portData.fxSource) setFxSource(portData.fxSource);
          if (portData.globalSummary) {
            setGlobalSummary(portData.globalSummary);
          }
        }
      }
    } finally {
      setSyncing(false);
    }
  }, [activeSymbol, baseCurrency, market, timeframe]);

  const syncRef = useRef(handleSyncLiveData);
  syncRef.current = handleSyncLiveData;

  useEffect(() => {
    if (!settings.autoSyncEnabled) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        void syncRef.current();
      }
    }, 60_000);
    return () => clearInterval(timer);
  }, [settings.autoSyncEnabled]);

  async function handleRefreshAllScanner() {
    setScannerRefreshing(true);
    try {
      const qs = new URLSearchParams({
        market,
        symbol: activeSymbol,
        timeframe,
        scanner: "1",
        refresh: "1",
      });
      const res = await fetch(`/api/market?${qs.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as {
          dataSource: DataSourceMode;
          providerLabel?: string;
          syncedAt?: string | null;
          price: number;
          change: number;
          changePct: number;
          candles: IndicatorPoint[];
          forecast: AIForecast;
          watchlist: WatchlistSummary[];
          scanner: WatchlistSummary[];
        };
        setDataSource(data.dataSource);
        if (data.providerLabel) setProviderLabel(data.providerLabel);
        if (data.syncedAt !== undefined) setLastSyncedAt(data.syncedAt);
        setPrice(data.price);
        setChange(data.change);
        setChangePct(data.changePct);
        setCandles(data.candles);
        setForecast(data.forecast);
        setWatchlist(data.watchlist);
        setScanner(data.scanner);
      }
    } finally {
      setScannerRefreshing(false);
    }
  }

  async function handleTelegramDispatch() {
    const trimmed = alertMessage.trim();
    if (!trimmed) return;
    setDispatching(true);
    setDispatchFeedback(null);
    try {
      const res = await fetch("/api/telegram/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: activeSymbol,
          market,
          message: trimmed,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        logs?: TelegramAlert[];
        notifications?: NotificationItem[];
        error?: string;
      };
      if (res.ok && data.ok) {
        if (data.logs) setTelegramLogs(data.logs);
        if (data.notifications) setNotifications(data.notifications);
        setAlertMessage("");
        setDispatchFeedback("Alert published to Telegram channel.");
      } else {
        setDispatchFeedback(data.error ?? "Dispatch failed.");
      }
    } finally {
      setDispatching(false);
    }
  }

  async function handleMarkNotificationsRead() {
    setNotifMenuOpen(false);
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markNotificationsRead: true }),
    });
    if (res.ok) {
      const data = (await res.json()) as { notifications?: NotificationItem[] };
      if (data.notifications) setNotifications(data.notifications);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "terminal", label: "Trading Terminal", icon: Terminal },
    { id: "scanner", label: "AI Scanner", icon: Radar },
    { id: "portfolio", label: "Virtual Portfolio", icon: Briefcase },
    { id: "backtester", label: "AI Backtester", icon: Cpu },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const isUpForecast = forecast.direction === "UP";
  const isPositiveChange = change >= 0;
  const changeDecimals = getPriceDecimals(price, activeCurrency, activeSymbol);

  return (
    <div className="flex min-h-screen bg-[#090E1A] text-slate-100">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Fixed Sidebar (240px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[240px] flex-col justify-between border-r border-[#1E2E52] bg-[#0D1526] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Sidebar Brand Header */}
          <div className="flex h-16 items-center justify-between border-b border-[#1E2E52] px-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#29A8DF] shadow-[0_0_14px_rgba(41,168,223,0.35)]">
                <BarChart3 className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-bold tracking-tight text-white">
                    ConnectLn Markets
                  </span>
                  <span className="shrink-0 rounded border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#38BDF8]">
                    {market}
                  </span>
                </div>
                <div className="truncate text-[10px] text-slate-400">
                  markets.connectln.app
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="text-slate-400 hover:text-white lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 5 Primary Navigation Tabs */}
          <nav className="space-y-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    isActive
                      ? "border border-[#38BDF8]/30 bg-[#15213D] text-[#38BDF8] shadow-[inset_3px_0_0_#38BDF8]"
                      : "border border-transparent text-slate-400 hover:bg-[#111B33] hover:text-slate-200"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-[#38BDF8]" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile & Sign Out */}
        <div className="border-t border-[#1E2E52] p-3.5">
          <div className="mb-3 flex items-center gap-3 rounded-lg bg-[#111B33] p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#29A8DF]/20 text-xs font-bold text-[#38BDF8]">
              {initial.user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">
                {initial.user.name}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {initial.user.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 hover:text-[#FCA5A5]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#1E2E52] bg-[#0D1526]/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#1E2E52] bg-[#111B33] p-2 text-slate-300 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Active Market Session Badge */}
            <div
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 ${
                activeSessionStatus.status === "LIVE"
                  ? "border-[#10B981]/30 bg-[#10B981]/10"
                  : "border-amber-500/30 bg-amber-500/10"
              }`}
            >
              <span className="relative flex h-2 w-2">
                {activeSessionStatus.status === "LIVE" && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    activeSessionStatus.status === "LIVE"
                      ? "bg-[#10B981]"
                      : "bg-amber-400"
                  }`}
                />
              </span>
              <span
                className={`text-[11px] font-bold tracking-wider uppercase ${
                  activeSessionStatus.status === "LIVE"
                    ? "text-[#10B981]"
                    : "text-amber-300"
                }`}
              >
                {activeMarketConfig.flag} {market}: {activeSessionStatus.label}
              </span>
            </div>

            {/* Compact World Exchange Sessions Strip */}
            <div className="hidden items-center gap-1.5 xl:flex">
              {SESSION_BADGE_DESKS.map((item) => {
                const sess = getMarketSessionStatus(item.market);
                const isLive = sess.status === "LIVE";
                return (
                  <button
                    key={item.market}
                    type="button"
                    onClick={() => {
                      if (item.market !== market) {
                        void fetchMarketState({
                          nextMarket: item.market,
                          nextTimeframe: timeframe,
                        });
                      }
                    }}
                    title={`${MARKET_CONFIGS[item.market].label} • ${MARKET_CONFIGS[item.market].sessionDesc}`}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                      market === item.market
                        ? "border-[#38BDF8]/50 bg-[#15213D] text-white"
                        : "border-[#1E2E52] bg-[#090E1A] text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isLive ? "bg-[#10B981]" : "bg-slate-500"
                      }`}
                    />
                    <span>{item.city}</span>
                    <span
                      className={isLive ? "text-[#10B981]" : "text-slate-500"}
                    >
                      {sess.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* 6-Market Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMarketMenuOpen((v) => !v);
                  setNotifMenuOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#1E2E52] bg-[#111B33] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#38BDF8]/50"
              >
                <Globe className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>
                  {activeMarketConfig.flag} {activeMarketConfig.label}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {marketMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#1E2E52] bg-[#111B33] p-1.5 shadow-2xl">
                  {MARKET_LIST.map((m) => {
                    const opt = MARKET_CONFIGS[m];
                    const sess = getMarketSessionStatus(m);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setMarketMenuOpen(false);
                          if (opt.id !== market) {
                            void fetchMarketState({
                              nextMarket: opt.id,
                              nextTimeframe: timeframe,
                            });
                          }
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                          market === opt.id
                            ? "bg-[#29A8DF]/20 text-[#38BDF8]"
                            : "text-slate-300 hover:bg-[#15213D]"
                        }`}
                      >
                        <div>
                          <div className="font-semibold">
                            {opt.flag} {opt.label}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {opt.exchanges} • {sess.label}
                          </div>
                        </div>
                        {market === opt.id && (
                          <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Notifications Bell Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifMenuOpen((v) => !v);
                  setMarketMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#1E2E52] bg-[#111B33] text-slate-300 transition hover:border-[#38BDF8]/50 hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#38BDF8] px-1 text-[10px] font-bold text-[#090E1A]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#1E2E52] bg-[#111B33] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#1E2E52] px-4 py-2.5">
                    <span className="text-xs font-semibold text-white">
                      Terminal Alerts ({notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleMarkNotificationsRead}
                      className="cursor-pointer text-[11px] font-medium text-[#38BDF8] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 divide-y divide-[#1E2E52]/60 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-2.5 text-xs ${
                          n.read ? "opacity-70" : "bg-[#15213D]/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">
                            {n.title}
                          </span>
                          {!n.read && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {n.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar Pill */}
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#38BDF8]/40 bg-[#29A8DF]/20 text-xs font-bold text-[#38BDF8]">
              {initial.user.initials}
            </div>
          </div>
        </header>

        {/* Active Tab Viewport */}
        <main className="flex-1 p-4 sm:p-6">
          {activeTab === "terminal" && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              {/* Left Watchlist Panel */}
              <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] xl:col-span-2">
                <div className="flex items-center justify-between border-b border-[#1E2E52] px-4 py-3">
                  <span className="text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                    {activeMarketConfig.flag} {market} DESK
                  </span>
                  <Activity className="h-3.5 w-3.5 text-[#38BDF8]" />
                </div>
                <div className="divide-y divide-[#1E2E52]/60">
                  {watchlist.map((item) => {
                    const isSelected = item.symbol === activeSymbol;
                    const pos = item.change >= 0;
                    return (
                      <button
                        key={item.symbol}
                        type="button"
                        onClick={() =>
                          void fetchMarketState({
                            nextMarket: market,
                            nextSymbol: item.symbol,
                            nextTimeframe: timeframe,
                          })
                        }
                        className={`flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition ${
                          isSelected
                            ? "border-l-2 border-l-[#38BDF8] bg-[#15213D]"
                            : "hover:bg-[#15213D]/50"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1 text-xs font-bold text-white">
                            <span>{item.symbol}</span>
                          </div>
                          <div className="max-w-[90px] truncate text-[10px] text-slate-400">
                            {item.name}
                          </div>
                        </div>
                        <div className="font-mono-num shrink-0 text-right">
                          <div className="text-xs font-semibold text-white">
                            {formatPrice(item.price, item.currency, item.symbol)}
                          </div>
                          <div
                            className={`text-[10px] font-semibold ${
                              pos ? "text-[#10B981]" : "text-[#EF4444]"
                            }`}
                          >
                            {pos ? "+" : ""}
                            {item.changePct.toFixed(2)}%
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Center Chart & Active Ticker Header */}
              <div className="space-y-4 xl:col-span-7">
                {/* Active Symbol Header Card */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
                  <div className="flex items-center gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-xl font-bold tracking-tight text-white">
                          {activeSymbol}
                        </h1>
                        <span className="rounded border border-[#1E2E52] bg-[#090E1A] px-2 py-0.5 text-[10px] font-bold tracking-wider text-slate-300">
                          {activeExchange}
                        </span>
                        <span className="rounded border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                          {activeCurrency}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            dataSource === "LIVE_API"
                              ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]"
                              : "border-purple-400/30 bg-purple-500/10 text-purple-300"
                          }`}
                        >
                          {dataSource === "LIVE_API"
                            ? `LIVE • ${providerLabel}`
                            : "QUANT SIM"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {activeName} • {activeMarketConfig.sessionDesc}
                        {lastSyncedAt
                          ? ` • Synced ${new Date(lastSyncedAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => void handleSyncLiveData()}
                      disabled={syncing}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3.5 py-2 text-xs font-semibold text-[#38BDF8] transition hover:bg-[#29A8DF] hover:text-white disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          syncing ? "animate-spin" : ""
                        }`}
                      />
                      {syncing ? "Syncing..." : "Sync Live Data"}
                    </button>

                    <div className="text-right">
                      <div className="font-mono-num text-2xl font-bold text-white">
                        {formatPrice(price, activeCurrency, activeSymbol)}
                      </div>
                      <div className="mt-0.5 flex items-center justify-end gap-2 text-[11px] font-semibold">
                        <span
                          className={
                            isPositiveChange
                              ? "text-[#10B981]"
                              : "text-[#EF4444]"
                          }
                        >
                          {isPositiveChange ? "+" : ""}
                          {change.toFixed(changeDecimals)} (
                          {isPositiveChange ? "+" : ""}
                          {changePct.toFixed(2)}%)
                        </span>
                        <span
                          className={`flex items-center gap-1 ${
                            activeSessionStatus.status === "LIVE"
                              ? "text-[#10B981]"
                              : "text-amber-300"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              activeSessionStatus.status === "LIVE"
                                ? "bg-[#10B981]"
                                : "bg-amber-400"
                            }`}
                          />
                          {activeSessionStatus.label}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Candlestick + Indicators Chart */}
                <CandlestickChart
                  candles={candles}
                  market={market}
                  currency={activeCurrency}
                  symbol={activeSymbol}
                  timeframe={timeframe}
                  loading={chartLoading || syncing}
                  onTimeframeChange={(tf) =>
                    void fetchMarketState({
                      nextMarket: market,
                      nextSymbol: activeSymbol,
                      nextTimeframe: tf,
                    })
                  }
                />
              </div>

              {/* Right Column: AI Directional Target + Telegram Dispatch Center */}
              <div className="space-y-4 xl:col-span-3">
                {/* AI Directional Target Card */}
                <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-wider text-slate-300 uppercase">
                      AI Directional Target
                    </span>
                    <span className="rounded bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                      QUANT v4
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[#1E2E52] bg-[#090E1A] p-3.5">
                    <div>
                      <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                        FORECAST DIRECTION
                      </div>
                      <div
                        className={`mt-1 flex items-center gap-1 text-lg font-extrabold ${
                          isUpForecast ? "text-[#10B981]" : "text-[#EF4444]"
                        }`}
                      >
                        {isUpForecast ? (
                          <ChevronUp className="h-5 w-5" />
                        ) : (
                          <ChevronDown className="h-5 w-5" />
                        )}
                        {forecast.direction}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                        MODEL CONF.
                      </div>
                      <div className="font-mono-num mt-1 text-lg font-extrabold text-white">
                        {forecast.confidence.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between border-b border-[#1E2E52]/60 pb-2">
                      <span className="text-slate-400">Predicted Price</span>
                      <span className="font-mono-num font-bold text-[#38BDF8]">
                        {formatPrice(
                          forecast.predictedPrice,
                          activeCurrency,
                          activeSymbol
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[#1E2E52]/60 pb-2">
                      <span className="text-slate-400">Lower Band limit</span>
                      <span className="font-mono-num font-semibold text-slate-200">
                        {formatPrice(
                          forecast.lowerBandLimit,
                          activeCurrency,
                          activeSymbol
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pb-1">
                      <span className="text-slate-400">Upper Band limit</span>
                      <span className="font-mono-num font-semibold text-slate-200">
                        {formatPrice(
                          forecast.upperBandLimit,
                          activeCurrency,
                          activeSymbol
                        )}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 rounded-lg border border-[#1E2E52] bg-[#090E1A]/80 px-3 py-2 text-[11px] leading-relaxed text-slate-400">
                    {forecast.signalSummary}
                  </p>
                </div>

                {/* Telegram Dispatch Center Card */}
                <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-5">
                  <div className="flex items-center gap-2">
                    <Send className="h-4 w-4 text-[#38BDF8]" />
                    <h2 className="text-xs font-bold tracking-wider text-slate-200 uppercase">
                      Telegram Dispatch Center
                    </h2>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Broadcast live alerts to{" "}
                    <span className="font-semibold text-[#38BDF8]">
                      {settings.telegramChatId || "@connectln_signals_desk"}
                    </span>
                    .
                  </p>

                  <textarea
                    rows={3}
                    value={alertMessage}
                    onChange={(e) => setAlertMessage(e.target.value)}
                    placeholder={`Type alert details (e.g. ${activeSymbol} RSI crossed 30. Buying support zones.)`}
                    className="mt-3 w-full resize-none rounded-lg border border-[#1E2E52] bg-[#090E1A] p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                  />

                  {dispatchFeedback && (
                    <div className="mt-2 text-[11px] font-medium text-[#10B981]">
                      {dispatchFeedback}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleTelegramDispatch()}
                    disabled={dispatching || !alertMessage.trim()}
                    className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#29A8DF] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {dispatching ? "Publishing..." : "Publish to Telegram"}
                  </button>

                  {/* Recent Dispatch Log */}
                  <div className="mt-4 border-t border-[#1E2E52] pt-3">
                    <div className="mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      Recent Dispatch Log
                    </div>
                    <div className="max-h-36 space-y-2 overflow-y-auto pr-1">
                      {telegramLogs.slice(0, 4).map((log) => (
                        <div
                          key={log.id}
                          className="rounded-lg border border-[#1E2E52] bg-[#090E1A] p-2.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#38BDF8]">
                              {log.symbol} ({log.market})
                            </span>
                            <span className="rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#10B981]">
                              {log.status}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-slate-300">
                            {log.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "scanner" && (
            <ScannerTab
              items={scanner}
              dataSource={dataSource}
              providerLabel={providerLabel}
              refreshing={scannerRefreshing}
              onRefreshAllLive={() => void handleRefreshAllScanner()}
              onOpenTerminal={(sym, mkt) => {
                setActiveTab("terminal");
                void fetchMarketState({
                  nextMarket: mkt,
                  nextSymbol: sym,
                  nextTimeframe: timeframe,
                });
              }}
            />
          )}

          {activeTab === "portfolio" && (
            <PortfolioTab
              market={market}
              portfolio={portfolio}
              globalSummary={globalSummary}
              baseCurrency={baseCurrency}
              priceSource={dataSource}
              fxSource={fxSource}
              onBaseCurrencyChange={(nextBase) =>
                void handleBaseCurrencyChange(nextBase)
              }
              watchlist={watchlist}
              allTickers={scanner}
              onTradeComplete={(updated, updatedGlobal) => {
                setPortfolio(updated);
                if (updatedGlobal) setGlobalSummary(updatedGlobal);
              }}
            />
          )}

          {activeTab === "backtester" && (
            <BacktesterTab
              market={market}
              activeSymbol={activeSymbol}
              allTickers={scanner}
            />
          )}

          {activeTab === "settings" && (
            <SettingsTab
              settings={settings}
              onSettingsSaved={(updated) => {
                setSettings(updated);
                if (updated.dataFeedProvider === "simulated") {
                  setDataSource("SIMULATED");
                  setProviderLabel("Simulated Quant Engine");
                } else {
                  setDataSource("LIVE_API");
                  setProviderLabel(
                    updated.dataFeedProvider === "yahoo"
                      ? "Yahoo Finance"
                      : updated.dataFeedProvider
                  );
                }
                if (updated.baseCurrency !== baseCurrency) {
                  void handleBaseCurrencyChange(updated.baseCurrency);
                }
                if (updated.dataFeedProvider !== "simulated") {
                  void fetchMarketState({
                    nextMarket: market,
                    nextSymbol: activeSymbol,
                    nextTimeframe: timeframe,
                  });
                }
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
