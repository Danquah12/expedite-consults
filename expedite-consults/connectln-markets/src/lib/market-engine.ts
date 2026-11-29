import type {
  AIForecast,
  BacktestResult,
  BacktestStrategy,
  BacktestTrade,
  CurrencyCode,
  EquityPoint,
  IndicatorPoint,
  MarketType,
  OHLCBar,
  TickerRecord,
  Timeframe,
  WatchlistSummary,
} from "./types";
import { formatPrice, isValidMarket, MARKET_CONFIGS } from "./world-markets";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundN(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

function inferDecimals(values: number[]): number {
  const ref = values[values.length - 1] ?? 100;
  return ref > 0 && ref < 10 ? 4 : 2;
}

export function formatCurrency(
  value: number,
  marketOrCurrency: MarketType | CurrencyCode,
  symbol?: string
): string {
  const currency: CurrencyCode = isValidMarket(marketOrCurrency)
    ? MARKET_CONFIGS[marketOrCurrency].defaultCurrency
    : marketOrCurrency;
  return formatPrice(value, currency, symbol);
}

export function formatBarTime(timestamp: number, timeframe: Timeframe): string {
  const d = new Date(timestamp);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const day = d.getDate();
  const mon = months[d.getMonth()];
  if (timeframe === "1D" || timeframe === "1W") {
    return `${day} ${mon}`;
  }
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "pm" : "am";
  hours = hours % 12 || 12;
  return `${day} ${mon}, ${hours}:${mins} ${ampm}`;
}

export function computeSMA(values: number[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length === 0 || period <= 0) return result;
  const dec = inferDecimals(values);
  let running = 0;
  for (let i = 0; i < values.length; i++) {
    running += values[i];
    if (i >= period) {
      running -= values[i - period];
    }
    if (i >= period - 1) {
      result[i] = roundN(running / period, dec);
    } else if (i >= Math.min(4, period - 1)) {
      result[i] = roundN(running / (i + 1), dec);
    }
  }
  return result;
}

export function computeEMA(values: number[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length === 0 || period <= 0) return result;
  const dec = inferDecimals(values);
  const k = 2 / (period + 1);
  let ema = values[0];
  result[0] = roundN(ema, dec);
  for (let i = 1; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    result[i] = roundN(ema, dec);
  }
  return result;
}

export function computeBollingerBands(
  values: number[],
  period = 20,
  stdMult = 2
): {
  upper: (number | null)[];
  middle: (number | null)[];
  lower: (number | null)[];
} {
  const dec = inferDecimals(values);
  const upper: (number | null)[] = new Array(values.length).fill(null);
  const middle: (number | null)[] = new Array(values.length).fill(null);
  const lower: (number | null)[] = new Array(values.length).fill(null);

  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - period + 1);
    const slice = values.slice(start, i + 1);
    if (slice.length < 5) continue;
    const mean = slice.reduce((acc, v) => acc + v, 0) / slice.length;
    const variance =
      slice.reduce((acc, v) => acc + (v - mean) ** 2, 0) / slice.length;
    const std = Math.sqrt(variance);
    middle[i] = roundN(mean, dec);
    upper[i] = roundN(mean + stdMult * std, dec);
    lower[i] = roundN(mean - stdMult * std, dec);
  }

  return { upper, middle, lower };
}

export function computeRSI(values: number[], period = 14): (number | null)[] {
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < 2) return result;

  let avgGain = 0;
  let avgLoss = 0;

  for (let i = 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;

    if (i <= period) {
      avgGain += gain;
      avgLoss += loss;
      if (i === period) {
        avgGain /= period;
        avgLoss /= period;
        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        result[i] = round2(avgLoss === 0 ? 100 : 100 - 100 / (1 + rs));
      } else if (i >= 3) {
        const tempGain = avgGain / i;
        const tempLoss = avgLoss / i;
        const rs = tempLoss === 0 ? 100 : tempGain / tempLoss;
        result[i] = round2(tempLoss === 0 ? 100 : 100 - 100 / (1 + rs));
      }
    } else {
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      result[i] = round2(avgLoss === 0 ? 100 : 100 - 100 / (1 + rs));
    }
  }

  return result;
}

export function enrichCandles(candles: OHLCBar[]): IndicatorPoint[] {
  const closes = candles.map((c) => c.close);
  const ema20 = computeEMA(closes, 20);
  const sma50 = computeSMA(closes, 50);
  const bb = computeBollingerBands(closes, 20, 2);
  const rsi14 = computeRSI(closes, 14);

  return candles.map((bar, idx) => ({
    ...bar,
    ema20: ema20[idx],
    sma50: sma50[idx],
    bbUpper: bb.upper[idx],
    bbMiddle: bb.middle[idx],
    bbLower: bb.lower[idx],
    rsi14: rsi14[idx],
  }));
}

export function resampleCandles(
  baseCandles: OHLCBar[],
  timeframe: Timeframe
): OHLCBar[] {
  if (baseCandles.length === 0 || timeframe === "15m") {
    return baseCandles;
  }

  const multiplierMap: Record<Timeframe, number> = {
    "15m": 1,
    "1H": 4,
    "1D": 24,
    "1W": 96,
  };
  const stepMsMap: Record<Timeframe, number> = {
    "15m": 15 * 60 * 1000,
    "1H": 60 * 60 * 1000,
    "1D": 24 * 60 * 60 * 1000,
    "1W": 7 * 24 * 60 * 60 * 1000,
  };

  const count = baseCandles.length;
  const lastBar = baseCandles[count - 1];
  const dec = lastBar.close > 0 && lastBar.close < 10 ? 4 : 2;
  const minStep = dec === 4 ? 0.0001 : 0.01;
  const stepMs = stepMsMap[timeframe];
  const volScale = Math.sqrt(multiplierMap[timeframe]);

  return baseCandles.map((bar, idx) => {
    const barsFromEnd = count - 1 - idx;
    const ts = lastBar.timestamp - barsFromEnd * stepMs;
    const mid = (bar.open + bar.close) / 2;
    const spread =
      Math.max(minStep, bar.high - bar.low) * (1 + (volScale - 1) * 0.35);
    const open =
      idx === count - 1
        ? bar.open
        : roundN(bar.open + (bar.open - mid) * (volScale - 1) * 0.12, dec);
    const close = bar.close;
    const high = roundN(Math.max(open, close) + spread * 0.42, dec);
    const low = roundN(
      Math.max(minStep, Math.min(open, close) - spread * 0.42),
      dec
    );
    return {
      timestamp: ts,
      timeLabel: formatBarTime(ts, timeframe),
      open,
      high,
      low,
      close,
      volume: Math.round(bar.volume * volScale),
    };
  });
}

export function computeAIForecast(
  candles: OHLCBar[],
  rsiOversold = 30,
  rsiOverbought = 70
): AIForecast {
  const enriched = enrichCandles(candles);
  const latest = enriched[enriched.length - 1];
  const prev = enriched[Math.max(0, enriched.length - 4)];
  const price = latest.close;
  const dec = price > 0 && price < 10 ? 4 : 2;
  const ema20 = latest.ema20 ?? price;
  const sma50 = latest.sma50 ?? price;
  const rsi14 = latest.rsi14 ?? 50;
  const bbUpper = latest.bbUpper ?? roundN(price * 1.03, dec);
  const bbLower = latest.bbLower ?? roundN(price * 0.97, dec);

  let bullScore = 0;

  const emaSpreadPct = ((ema20 - sma50) / Math.max(0.0001, sma50)) * 100;
  if (ema20 > sma50) bullScore += 1.4 + Math.min(1.2, emaSpreadPct * 0.25);
  else bullScore -= 1.4 + Math.min(1.2, Math.abs(emaSpreadPct) * 0.25);

  if (price >= ema20) bullScore += 0.9;
  else bullScore -= 0.9;

  const momentumPct =
    ((price - prev.close) / Math.max(0.0001, prev.close)) * 100;
  bullScore += Math.max(-1.5, Math.min(1.5, momentumPct * 0.55));

  if (rsi14 <= rsiOversold) {
    bullScore += 1.3;
  } else if (rsi14 >= rsiOverbought) {
    bullScore -= 0.8;
  } else if (rsi14 >= 52) {
    bullScore += 0.7;
  } else {
    bullScore -= 0.4;
  }

  const bodyRatio =
    (latest.close - latest.open) /
    Math.max(0.0001, latest.high - latest.low);
  bullScore += bodyRatio * 0.7;

  const direction: "UP" | "DOWN" = bullScore >= 0 ? "UP" : "DOWN";
  const rawMag = Math.min(4.6, Math.abs(bullScore));
  const confidence = round2(Math.min(94.8, Math.max(54.2, 58.5 + rawMag * 7.6)));

  const bandWidth = Math.max(price * 0.014, bbUpper - bbLower);
  const expectedMovePct =
    (direction === "UP" ? 1 : -1) *
    (0.008 + (confidence - 50) / 2200) *
    (1 + Math.min(0.45, bandWidth / Math.max(0.0001, price)));

  const predictedPrice = roundN(price * (1 + expectedMovePct), dec);
  const halfCone = Math.max(price * 0.011, bandWidth * 0.34);
  const lowerBandLimit = roundN(
    Math.min(predictedPrice, price) - halfCone * 0.65,
    dec
  );
  const upperBandLimit = roundN(
    Math.max(predictedPrice, price) + halfCone * 0.65,
    dec
  );
  const upsidePct = round2(
    ((predictedPrice - price) / Math.max(0.0001, price)) * 100
  );

  let emaTrend: "BULLISH" | "BEARISH" | "NEUTRAL" = "NEUTRAL";
  if (ema20 > sma50 * 1.0015) emaTrend = "BULLISH";
  else if (ema20 < sma50 * 0.9985) emaTrend = "BEARISH";

  const signalSummary =
    direction === "UP"
      ? `EMA(20) ${emaTrend === "BULLISH" ? "above" : "converging on"} SMA(50) with RSI(14) at ${rsi14.toFixed(1)}`
      : `Momentum cooling near RSI(14) ${rsi14.toFixed(1)} with resistance near upper band`;

  return {
    direction,
    confidence,
    predictedPrice,
    lowerBandLimit,
    upperBandLimit,
    upsidePct,
    emaTrend,
    latestRsi: round2(rsi14),
    latestEma20: roundN(ema20, dec),
    latestSma50: roundN(sma50, dec),
    signalSummary,
  };
}

export function buildWatchlistSummary(
  ticker: TickerRecord,
  rsiOversold = 30,
  rsiOverbought = 70
): WatchlistSummary {
  const enriched = enrichCandles(ticker.candles);
  const latest = enriched[enriched.length - 1];
  const prev = enriched[Math.max(0, enriched.length - 2)];
  const dec = latest.close > 0 && latest.close < 10 ? 4 : 2;
  const change = roundN(latest.close - prev.close, dec);
  const changePct = round2(
    (change / Math.max(0.0001, prev.close)) * 100
  );
  const forecast = computeAIForecast(ticker.candles, rsiOversold, rsiOverbought);

  return {
    symbol: ticker.symbol,
    name: ticker.name,
    market: ticker.market,
    exchange: ticker.exchange,
    sector: ticker.sector,
    currency: ticker.currency,
    price: latest.close,
    prevClose: prev.close,
    change,
    changePct,
    rsi14: latest.rsi14 ?? 50,
    ema20: latest.ema20 ?? latest.close,
    sma50: latest.sma50 ?? latest.close,
    forecast,
  };
}

export function generateNextCandleTick(
  candles: OHLCBar[],
  timeframe: Timeframe = "15m",
  overrideClose?: number
): OHLCBar {
  const last = candles[candles.length - 1];
  const enriched = enrichCandles(candles);
  const latestInd = enriched[enriched.length - 1];
  const ema20 = latestInd.ema20 ?? last.close;
  const dec = last.close > 0 && last.close < 10 ? 4 : 2;
  const minFloor = dec === 4 ? 0.0001 : 0.01;

  const driftBias = last.close >= ema20 ? 0.0014 : -0.0011;
  const randomShock = (Math.random() - 0.48) * 0.0095;
  const deltaPct = driftBias + randomShock;

  const open = last.close;
  const close =
    overrideClose !== undefined && Number.isFinite(overrideClose) && overrideClose > 0
      ? roundN(overrideClose, dec)
      : roundN(Math.max(minFloor, open * (1 + deltaPct)), dec);
  const wickFactor = 0.002 + Math.random() * 0.0045;
  const high = roundN(Math.max(open, close) * (1 + wickFactor), dec);
  const low = roundN(
    Math.max(minFloor, Math.min(open, close) * (1 - wickFactor)),
    dec
  );
  const stepMs = 15 * 60 * 1000;
  const timestamp = last.timestamp + stepMs;

  return {
    timestamp,
    timeLabel: formatBarTime(timestamp, timeframe),
    open,
    high,
    low,
    close,
    volume: Math.round(last.volume * (0.82 + Math.random() * 0.46)),
  };
}

export function runBacktestEngine(params: {
  symbol: string;
  market: MarketType;
  currency?: CurrencyCode;
  candles: OHLCBar[];
  strategy: BacktestStrategy;
  initialCapital: number;
  lookback: number;
  rsiOversold?: number;
  rsiOverbought?: number;
}): BacktestResult {
  const {
    symbol,
    market,
    currency,
    candles,
    strategy,
    initialCapital,
    lookback,
    rsiOversold = 30,
    rsiOverbought = 70,
  } = params;

  const resolvedCurrency = currency ?? MARKET_CONFIGS[market].defaultCurrency;
  const sliced = candles.slice(-Math.max(25, Math.min(candles.length, lookback)));
  const enriched = enrichCandles(sliced);

  let cash = initialCapital;
  let shares = 0;
  let entryPrice = 0;
  let entryTime = "";

  const trades: BacktestTrade[] = [];
  const equityCurve: EquityPoint[] = [];
  const basePrice = enriched[0].close;
  const dec = basePrice > 0 && basePrice < 10 ? 4 : 2;

  let peakEquity = initialCapital;
  let maxDrawdownPct = 0;
  const returns: number[] = [];
  let prevEquity = initialCapital;

  for (let i = 1; i < enriched.length; i++) {
    const bar = enriched[i];
    const prev = enriched[i - 1];
    const price = bar.close;

    const ema20 = bar.ema20 ?? price;
    const sma50 = bar.sma50 ?? price;
    const prevEma20 = prev.ema20 ?? prev.close;
    const prevSma50 = prev.sma50 ?? prev.close;
    const rsi = bar.rsi14 ?? 50;
    const bbLower = bar.bbLower ?? price * 0.98;
    const bbUpper = bar.bbUpper ?? price * 1.02;
    const bbMiddle = bar.bbMiddle ?? price;

    let buySignal = false;
    let sellSignal = false;

    if (strategy === "EMA 20/50 Crossover") {
      buySignal =
        (prevEma20 <= prevSma50 && ema20 > sma50) ||
        (shares === 0 && ema20 > sma50 && price > ema20);
      sellSignal =
        (prevEma20 >= prevSma50 && ema20 < sma50) ||
        (shares > 0 && price < ema20 * 0.992);
    } else if (strategy === "RSI Mean Reversion") {
      buySignal = rsi <= rsiOversold + 8;
      sellSignal = rsi >= rsiOverbought - 6;
    } else if (strategy === "Bollinger Breakout") {
      buySignal =
        price <= bbLower * 1.003 ||
        (price > bbMiddle && prev.close <= bbMiddle);
      sellSignal = price >= bbUpper * 0.997;
    } else {
      const bullScore =
        (ema20 > sma50 ? 1 : -1) +
        (price > ema20 ? 0.8 : -0.8) +
        (rsi < 45 ? 0.9 : rsi > 68 ? -1.1 : 0.3) +
        (price < bbMiddle ? 0.4 : -0.2);
      buySignal = bullScore >= 1.1;
      sellSignal = bullScore <= -0.7;
    }

    if (shares === 0 && buySignal) {
      const alloc = cash * 0.95;
      const qty =
        alloc / price < 2
          ? roundN(alloc / price, 4)
          : Math.max(1, Math.floor(alloc / price));
      if (qty > 0 && qty * price <= cash) {
        shares = qty;
        cash -= qty * price;
        entryPrice = price;
        entryTime = bar.timeLabel;
      }
    } else if (shares > 0 && (sellSignal || i === enriched.length - 1)) {
      const proceeds = shares * price;
      const pnl = round2(proceeds - shares * entryPrice);
      const pnlPct = round2(((price - entryPrice) / Math.max(0.0001, entryPrice)) * 100);
      trades.push({
        id: `BT-${trades.length + 1}`,
        entryTime,
        exitTime: bar.timeLabel,
        side: "LONG",
        qty: shares,
        entryPrice: roundN(entryPrice, dec),
        exitPrice: roundN(price, dec),
        pnl,
        pnlPct,
      });
      cash += proceeds;
      shares = 0;
      entryPrice = 0;
    }

    const equity = round2(cash + shares * price);
    const benchmark = round2(initialCapital * (price / Math.max(0.0001, basePrice)));
    if (equity > peakEquity) peakEquity = equity;
    const dd = ((peakEquity - equity) / Math.max(1, peakEquity)) * 100;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;

    const periodRet = (equity - prevEquity) / Math.max(1, prevEquity);
    returns.push(periodRet);
    prevEquity = equity;

    equityCurve.push({
      index: i,
      label: bar.timeLabel,
      equity,
      benchmark,
    });
  }

  const finalCapital =
    equityCurve.length > 0
      ? equityCurve[equityCurve.length - 1].equity
      : initialCapital;
  const totalReturnPct = round2(
    ((finalCapital - initialCapital) / initialCapital) * 100
  );
  const wins = trades.filter((t) => t.pnl > 0).length;
  const winRatePct =
    trades.length > 0 ? round2((wins / trades.length) * 100) : 0;

  const avgRet =
    returns.length > 0
      ? returns.reduce((a, b) => a + b, 0) / returns.length
      : 0;
  const variance =
    returns.length > 1
      ? returns.reduce((a, r) => a + (r - avgRet) ** 2, 0) / returns.length
      : 0.0001;
  const stdDev = Math.max(0.0001, Math.sqrt(variance));
  const sharpeRatio = round2((avgRet / stdDev) * Math.sqrt(252));

  return {
    symbol,
    market,
    currency: resolvedCurrency,
    strategy,
    initialCapital: round2(initialCapital),
    finalCapital: round2(finalCapital),
    totalReturnPct,
    winRatePct,
    maxDrawdownPct: round2(maxDrawdownPct),
    sharpeRatio,
    totalTrades: trades.length,
    equityCurve,
    trades: trades.reverse(),
  };
}
