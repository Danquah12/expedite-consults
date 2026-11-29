export type MarketType = "US" | "EU" | "UK" | "APAC" | "FX" | "CRYPTO";

export type CurrencyCode =
  | "USD"
  | "EUR"
  | "GBP"
  | "JPY"
  | "HKD"
  | "AUD"
  | "CHF"
  | "SGD";

export type BaseCurrencyCode = "USD" | "EUR" | "GBP" | "JPY";

export type DataFeedProvider =
  | "yahoo"
  | "twelvedata"
  | "finnhub"
  | "alphavantage"
  | "simulated";

export type DataSourceMode = "LIVE_API" | "SIMULATED";

export type Timeframe = "15m" | "1H" | "1D" | "1W";

export type DashboardTab =
  | "terminal"
  | "scanner"
  | "portfolio"
  | "backtester"
  | "settings";

export type BacktestStrategy =
  | "EMA 20/50 Crossover"
  | "RSI Mean Reversion"
  | "Bollinger Breakout"
  | "ConnectLn AI Ensemble";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  initials: string;
  role: string;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: string;
}

export interface OHLCBar {
  timestamp: number;
  timeLabel: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorPoint extends OHLCBar {
  ema20: number | null;
  sma50: number | null;
  bbUpper: number | null;
  bbMiddle: number | null;
  bbLower: number | null;
  rsi14: number | null;
}

export interface TickerRecord {
  symbol: string;
  name: string;
  market: MarketType;
  exchange: string;
  sector: string;
  currency: CurrencyCode;
  candles: OHLCBar[];
}

export interface AIForecast {
  direction: "UP" | "DOWN";
  confidence: number;
  predictedPrice: number;
  lowerBandLimit: number;
  upperBandLimit: number;
  upsidePct: number;
  emaTrend: "BULLISH" | "BEARISH" | "NEUTRAL";
  latestRsi: number;
  latestEma20: number;
  latestSma50: number;
  signalSummary: string;
}

export interface WatchlistSummary {
  symbol: string;
  name: string;
  market: MarketType;
  exchange: string;
  sector: string;
  currency: CurrencyCode;
  price: number;
  prevClose: number;
  change: number;
  changePct: number;
  rsi14: number;
  ema20: number;
  sma50: number;
  forecast: AIForecast;
}

export interface TelegramAlert {
  id: string;
  symbol: string;
  market: MarketType;
  message: string;
  chatId: string;
  status: "DISPATCHED" | "SIMULATED";
  createdAt: string;
}

export interface PortfolioPosition {
  symbol: string;
  market: MarketType;
  qty: number;
  avgPrice: number;
}

export interface PortfolioOrder {
  id: string;
  symbol: string;
  market: MarketType;
  side: "BUY" | "SELL";
  qty: number;
  price: number;
  total: number;
  status: "FILLED";
  executedAt: string;
}

export interface MarketPortfolio {
  cash: number;
  initialCash: number;
  positions: PortfolioPosition[];
  orders: PortfolioOrder[];
}

export interface EnrichedPosition extends PortfolioPosition {
  name: string;
  currency: CurrencyCode;
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
}

export interface MarketNetWorthBreakdown {
  market: MarketType;
  label: string;
  flag: string;
  deskCurrency: CurrencyCode;
  cashInBase: number;
  investedInBase: number;
  equityInBase: number;
  unrealizedPnlInBase: number;
  positionsCount: number;
}

export interface GlobalNetWorthSummary {
  baseCurrency: BaseCurrencyCode;
  totalEquity: number;
  totalCash: number;
  totalInvested: number;
  totalUnrealizedPnl: number;
  byMarket: MarketNetWorthBreakdown[];
}

export interface BacktestTrade {
  id: string;
  entryTime: string;
  exitTime: string;
  side: "LONG";
  qty: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  pnlPct: number;
}

export interface EquityPoint {
  index: number;
  label: string;
  equity: number;
  benchmark: number;
}

export interface BacktestResult {
  symbol: string;
  market: MarketType;
  currency: CurrencyCode;
  strategy: BacktestStrategy;
  initialCapital: number;
  finalCapital: number;
  totalReturnPct: number;
  winRatePct: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  totalTrades: number;
  equityCurve: EquityPoint[];
  trades: BacktestTrade[];
}

export interface AppSettings {
  telegramBotToken: string;
  telegramChatId: string;
  defaultMarket: MarketType;
  baseCurrency: BaseCurrencyCode;
  dataFeedProvider: DataFeedProvider;
  marketApiKey: string;
  rsiOversold: number;
  rsiOverbought: number;
  riskPerTradePct: number;
  confidenceThreshold: number;
  autoSyncEnabled: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  type: "signal" | "telegram" | "trade" | "sync";
  createdAt: string;
  read: boolean;
}

export interface ConnectLnStore {
  users: UserAccount[];
  tickers: TickerRecord[];
  portfolios: Record<MarketType, MarketPortfolio>;
  telegramLogs: TelegramAlert[];
  settings: AppSettings;
  notifications: NotificationItem[];
}
