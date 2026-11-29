import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { formatBarTime } from "./market-engine";
import type {
  ConnectLnStore,
  CurrencyCode,
  MarketPortfolio,
  MarketType,
  OHLCBar,
  TickerRecord,
} from "./types";
import {
  isValidBaseCurrency,
  isValidMarket,
  MARKET_LIST,
} from "./world-markets";

function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function roundN(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

function generateRealisticCandles(params: {
  seed: number;
  targetEndPrice: number;
  volatility: number;
  trendBias: number;
  count?: number;
}): OHLCBar[] {
  const { seed, targetEndPrice, volatility, trendBias, count = 60 } = params;
  const rng = createSeededRandom(seed);
  const decimals = targetEndPrice < 10 ? 4 : 2;
  const minFloor = decimals === 4 ? 0.0001 : 0.5;

  const rawCloses: number[] = [100];
  for (let i = 1; i < count; i++) {
    const wave = Math.sin(i * 0.34 + seed * 0.1) * volatility * 0.45;
    const shock = (rng() - 0.485) * volatility;
    const step = trendBias + wave + shock;
    const next = Math.max(20, rawCloses[i - 1] * (1 + step));
    rawCloses.push(next);
  }

  const scale = targetEndPrice / rawCloses[rawCloses.length - 1];
  const baseAnchor = new Date("2026-11-26T16:00:00-05:00").getTime();
  const stepMs = 15 * 60 * 1000;

  const bars: OHLCBar[] = [];
  for (let i = 0; i < count; i++) {
    const close = roundN(rawCloses[i] * scale, decimals);
    const prevClose =
      i === 0 ? roundN(close * (1 - trendBias), decimals) : bars[i - 1].close;
    const open = prevClose;
    const minWick = Math.max(
      decimals === 4 ? 0.0002 : 0.02,
      close * volatility * 0.12
    );
    const wickUp = Math.max(
      minWick,
      close * volatility * (0.18 + rng() * 0.55)
    );
    const wickDown = Math.max(
      minWick,
      close * volatility * (0.18 + rng() * 0.55)
    );
    const high = roundN(Math.max(open, close) + wickUp, decimals);
    const low = roundN(
      Math.max(minFloor, Math.min(open, close) - wickDown),
      decimals
    );
    const ts = baseAnchor - (count - 1 - i) * stepMs;

    bars.push({
      timestamp: ts,
      timeLabel: formatBarTime(ts, "15m"),
      open,
      high,
      low,
      close,
      volume: Math.round(145000 + rng() * 380000),
    });
  }

  const last = bars[bars.length - 1];
  last.close = roundN(targetEndPrice, decimals);
  last.high = roundN(Math.max(last.high, last.open, last.close), decimals);
  last.low = roundN(Math.min(last.low, last.open, last.close), decimals);
  return bars;
}

function buildSeedTickers(): TickerRecord[] {
  const specs: Array<{
    symbol: string;
    name: string;
    market: MarketType;
    exchange: string;
    sector: string;
    currency: CurrencyCode;
    price: number;
    volatility: number;
    trendBias: number;
    seed: number;
  }> = [
    // US Equities (USD) - 8
    {
      symbol: "AAPL",
      name: "Apple Inc.",
      market: "US",
      exchange: "NASDAQ - EQ",
      sector: "Consumer Tech",
      currency: "USD",
      price: 234.82,
      volatility: 0.0085,
      trendBias: 0.0014,
      seed: 101,
    },
    {
      symbol: "NVDA",
      name: "NVIDIA Corporation",
      market: "US",
      exchange: "NASDAQ - EQ",
      sector: "Semiconductors",
      currency: "USD",
      price: 146.82,
      volatility: 0.0135,
      trendBias: 0.0019,
      seed: 202,
    },
    {
      symbol: "MSFT",
      name: "Microsoft Corp.",
      market: "US",
      exchange: "NASDAQ - EQ",
      sector: "Enterprise Cloud",
      currency: "USD",
      price: 427.18,
      volatility: 0.0075,
      trendBias: 0.0011,
      seed: 404,
    },
    {
      symbol: "TSLA",
      name: "Tesla, Inc.",
      market: "US",
      exchange: "NASDAQ - EQ",
      sector: "EV & Autonomy",
      currency: "USD",
      price: 348.55,
      volatility: 0.016,
      trendBias: -0.0008,
      seed: 303,
    },
    {
      symbol: "AMZN",
      name: "Amazon.com Inc.",
      market: "US",
      exchange: "NASDAQ - EQ",
      sector: "Cloud & Retail",
      currency: "USD",
      price: 211.75,
      volatility: 0.0095,
      trendBias: 0.0009,
      seed: 606,
    },
    {
      symbol: "META",
      name: "Meta Platforms Inc.",
      market: "US",
      exchange: "NASDAQ - EQ",
      sector: "Digital Media",
      currency: "USD",
      price: 591.4,
      volatility: 0.011,
      trendBias: 0.0013,
      seed: 505,
    },
    {
      symbol: "GOOGL",
      name: "Alphabet Inc.",
      market: "US",
      exchange: "NASDAQ - EQ",
      sector: "AI & Search",
      currency: "USD",
      price: 178.92,
      volatility: 0.0088,
      trendBias: -0.0004,
      seed: 707,
    },
    {
      symbol: "SPY",
      name: "SPDR S&P 500 ETF Trust",
      market: "US",
      exchange: "NYSE ARCA - ETF",
      sector: "US Broad Index",
      currency: "USD",
      price: 598.65,
      volatility: 0.0055,
      trendBias: 0.0008,
      seed: 777,
    },
    {
      symbol: "QQQ",
      name: "Invesco QQQ Trust",
      market: "US",
      exchange: "NASDAQ - ETF",
      sector: "US Tech Index",
      currency: "USD",
      price: 508.2,
      volatility: 0.0068,
      trendBias: 0.001,
      seed: 778,
    },
    {
      symbol: "JPM",
      name: "JPMorgan Chase & Co.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Global Money Center Bank",
      currency: "USD",
      price: 248.4,
      volatility: 0.0082,
      trendBias: 0.0011,
      seed: 779,
    },
    {
      symbol: "GS",
      name: "The Goldman Sachs Group",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Investment Banking",
      currency: "USD",
      price: 598.1,
      volatility: 0.0094,
      trendBias: 0.0012,
      seed: 780,
    },
    {
      symbol: "MS",
      name: "Morgan Stanley",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Wealth & Institutional",
      currency: "USD",
      price: 132.7,
      volatility: 0.0089,
      trendBias: 0.0009,
      seed: 781,
    },
    {
      symbol: "BAC",
      name: "Bank of America Corp.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Commercial & Investment Bank",
      currency: "USD",
      price: 46.85,
      volatility: 0.0085,
      trendBias: 0.0008,
      seed: 782,
    },
    {
      symbol: "C",
      name: "Citigroup Inc.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Global Institutional Bank",
      currency: "USD",
      price: 70.4,
      volatility: 0.0092,
      trendBias: 0.0007,
      seed: 783,
    },
    {
      symbol: "WFC",
      name: "Wells Fargo & Company",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "US Commercial Banking",
      currency: "USD",
      price: 75.6,
      volatility: 0.0084,
      trendBias: 0.0008,
      seed: 784,
    },
    {
      symbol: "BLK",
      name: "BlackRock, Inc.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Institutional Asset Manager",
      currency: "USD",
      price: 1024.5,
      volatility: 0.008,
      trendBias: 0.001,
      seed: 785,
    },
    {
      symbol: "BRK-B",
      name: "Berkshire Hathaway Inc.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Insurance & Conglomerate",
      currency: "USD",
      price: 472.3,
      volatility: 0.0058,
      trendBias: 0.0007,
      seed: 786,
    },
    {
      symbol: "V",
      name: "Visa Inc.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Global Payments Rail",
      currency: "USD",
      price: 312.8,
      volatility: 0.0066,
      trendBias: 0.0009,
      seed: 787,
    },
    {
      symbol: "MA",
      name: "Mastercard Incorporated",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Global Payments Rail",
      currency: "USD",
      price: 528.4,
      volatility: 0.0069,
      trendBias: 0.0009,
      seed: 788,
    },
    {
      symbol: "AXP",
      name: "American Express Co.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Institutional Payments",
      currency: "USD",
      price: 298.6,
      volatility: 0.0079,
      trendBias: 0.001,
      seed: 789,
    },
    {
      symbol: "SCHW",
      name: "Charles Schwab Corp.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Brokerage & Custody",
      currency: "USD",
      price: 81.2,
      volatility: 0.0091,
      trendBias: 0.0008,
      seed: 790,
    },
    {
      symbol: "CME",
      name: "CME Group Inc.",
      market: "US",
      exchange: "NASDAQ - EXCH",
      sector: "Derivatives Exchange",
      currency: "USD",
      price: 234.9,
      volatility: 0.0064,
      trendBias: 0.0007,
      seed: 791,
    },
    {
      symbol: "ICE",
      name: "Intercontinental Exchange",
      market: "US",
      exchange: "NYSE - EXCH",
      sector: "Global Market Infrastructure",
      currency: "USD",
      price: 158.4,
      volatility: 0.0068,
      trendBias: 0.0007,
      seed: 792,
    },
    {
      symbol: "NDAQ",
      name: "Nasdaq, Inc.",
      market: "US",
      exchange: "NASDAQ - EXCH",
      sector: "Exchange & FinTech Data",
      currency: "USD",
      price: 80.75,
      volatility: 0.0074,
      trendBias: 0.0008,
      seed: 793,
    },
    {
      symbol: "SPGI",
      name: "S&P Global Inc.",
      market: "US",
      exchange: "NYSE - FIN",
      sector: "Credit Ratings & Indices",
      currency: "USD",
      price: 514.2,
      volatility: 0.0067,
      trendBias: 0.0008,
      seed: 794,
    },

    // Europe Equities (EUR) - 6
    {
      symbol: "ASML",
      name: "ASML Holding N.V.",
      market: "EU",
      exchange: "EURONEXT - EQ",
      sector: "Semiconductor Lithography",
      currency: "EUR",
      price: 682.4,
      volatility: 0.0115,
      trendBias: 0.0014,
      seed: 808,
    },
    {
      symbol: "SAP",
      name: "SAP SE",
      market: "EU",
      exchange: "XETRA - EQ",
      sector: "Enterprise Software",
      currency: "EUR",
      price: 224.85,
      volatility: 0.0078,
      trendBias: 0.0012,
      seed: 909,
    },
    {
      symbol: "LVMH",
      name: "LVMH Moet Hennessy",
      market: "EU",
      exchange: "EURONEXT - EQ",
      sector: "Luxury & Consumer",
      currency: "EUR",
      price: 618.3,
      volatility: 0.0092,
      trendBias: 0.0008,
      seed: 1010,
    },
    {
      symbol: "SIE",
      name: "Siemens AG",
      market: "EU",
      exchange: "XETRA - EQ",
      sector: "Industrial Automation",
      currency: "EUR",
      price: 186.45,
      volatility: 0.0086,
      trendBias: 0.001,
      seed: 1015,
    },
    {
      symbol: "AIR",
      name: "Airbus SE",
      market: "EU",
      exchange: "EURONEXT - EQ",
      sector: "Aerospace & Defense",
      currency: "EUR",
      price: 148.7,
      volatility: 0.0096,
      trendBias: 0.0006,
      seed: 1021,
    },
    {
      symbol: "OR",
      name: "L'Oreal S.A.",
      market: "EU",
      exchange: "EURONEXT - EQ",
      sector: "Consumer Staples",
      currency: "EUR",
      price: 342.9,
      volatility: 0.0074,
      trendBias: -0.0003,
      seed: 1033,
    },
    {
      symbol: "BNP.PA",
      name: "BNP Paribas S.A.",
      market: "EU",
      exchange: "EURONEXT - FIN",
      sector: "European Universal Bank",
      currency: "EUR",
      price: 59.4,
      volatility: 0.0091,
      trendBias: 0.0006,
      seed: 1034,
    },
    {
      symbol: "DBK.DE",
      name: "Deutsche Bank AG",
      market: "EU",
      exchange: "XETRA - FIN",
      sector: "Corporate & Investment Bank",
      currency: "EUR",
      price: 16.85,
      volatility: 0.0108,
      trendBias: 0.0008,
      seed: 1035,
    },
    {
      symbol: "ALV.DE",
      name: "Allianz SE",
      market: "EU",
      exchange: "XETRA - FIN",
      sector: "Institutional Insurance & PIMCO",
      currency: "EUR",
      price: 296.4,
      volatility: 0.0071,
      trendBias: 0.0007,
      seed: 1036,
    },
    {
      symbol: "SAN.MC",
      name: "Banco Santander, S.A.",
      market: "EU",
      exchange: "BME - FIN",
      sector: "Global Retail & CIB",
      currency: "EUR",
      price: 4.62,
      volatility: 0.0098,
      trendBias: 0.0007,
      seed: 1037,
    },
    {
      symbol: "INGA.AS",
      name: "ING Groep N.V.",
      market: "EU",
      exchange: "EURONEXT - FIN",
      sector: "Benelux & European Banking",
      currency: "EUR",
      price: 15.18,
      volatility: 0.009,
      trendBias: 0.0006,
      seed: 1038,
    },
    {
      symbol: "DB1.DE",
      name: "Deutsche Boerse AG",
      market: "EU",
      exchange: "XETRA - EXCH",
      sector: "European Exchange & Clearing",
      currency: "EUR",
      price: 218.6,
      volatility: 0.0068,
      trendBias: 0.0008,
      seed: 1039,
    },
    {
      symbol: "ENX.PA",
      name: "Euronext N.V.",
      market: "EU",
      exchange: "EURONEXT - EXCH",
      sector: "Pan-European Exchange Group",
      currency: "EUR",
      price: 106.2,
      volatility: 0.0072,
      trendBias: 0.0007,
      seed: 1040,
    },
    {
      symbol: "UBSG.SW",
      name: "UBS Group AG",
      market: "EU",
      exchange: "SIX - FIN",
      sector: "Global Wealth Management",
      currency: "CHF",
      price: 28.9,
      volatility: 0.0089,
      trendBias: 0.0009,
      seed: 1041,
    },

    // UK Equities (GBP) - 5
    {
      symbol: "AZN.L",
      name: "AstraZeneca PLC",
      market: "UK",
      exchange: "LSE - EQ",
      sector: "Pharmaceuticals",
      currency: "GBP",
      price: 104.8,
      volatility: 0.0084,
      trendBias: 0.0011,
      seed: 1212,
    },
    {
      symbol: "SHEL.L",
      name: "Shell plc",
      market: "UK",
      exchange: "LSE - EQ",
      sector: "Global Energy",
      currency: "GBP",
      price: 25.84,
      volatility: 0.0112,
      trendBias: -0.0005,
      seed: 1313,
    },
    {
      symbol: "HSBA.L",
      name: "HSBC Holdings plc",
      market: "UK",
      exchange: "LSE - EQ",
      sector: "Global Banking",
      currency: "GBP",
      price: 7.42,
      volatility: 0.0088,
      trendBias: 0.0009,
      seed: 1327,
    },
    {
      symbol: "ULVR.L",
      name: "Unilever PLC",
      market: "UK",
      exchange: "LSE - EQ",
      sector: "Consumer Goods",
      currency: "GBP",
      price: 46.92,
      volatility: 0.0068,
      trendBias: 0.0007,
      seed: 1341,
    },
    {
      symbol: "BP.L",
      name: "BP p.l.c.",
      market: "UK",
      exchange: "LSE - EQ",
      sector: "Integrated Oil & Gas",
      currency: "GBP",
      price: 3.96,
      volatility: 0.012,
      trendBias: -0.0006,
      seed: 1355,
    },
    {
      symbol: "BARC.L",
      name: "Barclays PLC",
      market: "UK",
      exchange: "LSE - FIN",
      sector: "UK Investment & Retail Bank",
      currency: "GBP",
      price: 2.64,
      volatility: 0.0102,
      trendBias: 0.0009,
      seed: 1356,
    },
    {
      symbol: "LLOY.L",
      name: "Lloyds Banking Group plc",
      market: "UK",
      exchange: "LSE - FIN",
      sector: "UK Commercial Banking",
      currency: "GBP",
      price: 0.56,
      volatility: 0.0094,
      trendBias: 0.0005,
      seed: 1357,
    },
    {
      symbol: "LSEG.L",
      name: "London Stock Exchange Group",
      market: "UK",
      exchange: "LSE - EXCH",
      sector: "Global Market Infrastructure",
      currency: "GBP",
      price: 112.4,
      volatility: 0.0068,
      trendBias: 0.0008,
      seed: 1358,
    },
    {
      symbol: "STAN.L",
      name: "Standard Chartered PLC",
      market: "UK",
      exchange: "LSE - FIN",
      sector: "Cross-Border Trade Banking",
      currency: "GBP",
      price: 9.85,
      volatility: 0.0098,
      trendBias: 0.0008,
      seed: 1359,
    },
    {
      symbol: "NWG.L",
      name: "NatWest Group plc",
      market: "UK",
      exchange: "LSE - FIN",
      sector: "UK Commercial Banking",
      currency: "GBP",
      price: 4.02,
      volatility: 0.0096,
      trendBias: 0.0007,
      seed: 1360,
    },
    {
      symbol: "PRU.L",
      name: "Prudential plc",
      market: "UK",
      exchange: "LSE - FIN",
      sector: "Asia/Africa Life & Asset Mgmt",
      currency: "GBP",
      price: 6.45,
      volatility: 0.0104,
      trendBias: 0.0004,
      seed: 1361,
    },

    // Asia-Pacific (JPY / HKD / AUD / USD) - 6
    {
      symbol: "7203.T",
      name: "Toyota Motor Corp.",
      market: "APAC",
      exchange: "TSE - EQ",
      sector: "Automotive & Mobility",
      currency: "JPY",
      price: 2685,
      volatility: 0.0094,
      trendBias: 0.0011,
      seed: 1414,
    },
    {
      symbol: "6758.T",
      name: "Sony Group Corp.",
      market: "APAC",
      exchange: "TSE - EQ",
      sector: "Tech & Entertainment",
      currency: "JPY",
      price: 3045,
      volatility: 0.0108,
      trendBias: 0.0014,
      seed: 1428,
    },
    {
      symbol: "9988.HK",
      name: "Alibaba Group Holding",
      market: "APAC",
      exchange: "HKEX - EQ",
      sector: "E-Commerce & Cloud",
      currency: "HKD",
      price: 86.4,
      volatility: 0.0145,
      trendBias: 0.0005,
      seed: 1442,
    },
    {
      symbol: "0700.HK",
      name: "Tencent Holdings Ltd.",
      market: "APAC",
      exchange: "HKEX - EQ",
      sector: "Digital Platforms",
      currency: "HKD",
      price: 408.6,
      volatility: 0.0128,
      trendBias: 0.0012,
      seed: 1456,
    },
    {
      symbol: "BHP.AX",
      name: "BHP Group Limited",
      market: "APAC",
      exchange: "ASX - EQ",
      sector: "Global Mining",
      currency: "AUD",
      price: 41.35,
      volatility: 0.0096,
      trendBias: -0.0004,
      seed: 1470,
    },
    {
      symbol: "TSM",
      name: "Taiwan Semiconductor ADR",
      market: "APAC",
      exchange: "NYSE - ADR",
      sector: "Foundry Semiconductors",
      currency: "USD",
      price: 192.4,
      volatility: 0.0124,
      trendBias: 0.0017,
      seed: 1484,
    },
    {
      symbol: "8306.T",
      name: "Mitsubishi UFJ Financial Group",
      market: "APAC",
      exchange: "TSE - FIN",
      sector: "Japan Mega-Bank",
      currency: "JPY",
      price: 1842,
      volatility: 0.0092,
      trendBias: 0.001,
      seed: 1485,
    },
    {
      symbol: "8316.T",
      name: "Sumitomo Mitsui Financial",
      market: "APAC",
      exchange: "TSE - FIN",
      sector: "Japan Commercial Bank",
      currency: "JPY",
      price: 3680,
      volatility: 0.0095,
      trendBias: 0.0009,
      seed: 1486,
    },
    {
      symbol: "8604.T",
      name: "Nomura Holdings, Inc.",
      market: "APAC",
      exchange: "TSE - FIN",
      sector: "Japan Investment Bank",
      currency: "JPY",
      price: 912,
      volatility: 0.0112,
      trendBias: 0.0008,
      seed: 1487,
    },
    {
      symbol: "0388.HK",
      name: "Hong Kong Exchanges & Clearing",
      market: "APAC",
      exchange: "HKEX - EXCH",
      sector: "Asian Exchange Operator",
      currency: "HKD",
      price: 302.4,
      volatility: 0.0118,
      trendBias: 0.0007,
      seed: 1488,
    },
    {
      symbol: "1299.HK",
      name: "AIA Group Limited",
      market: "APAC",
      exchange: "HKEX - FIN",
      sector: "Pan-Asian Insurance",
      currency: "HKD",
      price: 57.8,
      volatility: 0.0096,
      trendBias: 0.0005,
      seed: 1489,
    },
    {
      symbol: "CBA.AX",
      name: "Commonwealth Bank of Australia",
      market: "APAC",
      exchange: "ASX - FIN",
      sector: "Australian Major Bank",
      currency: "AUD",
      price: 156.2,
      volatility: 0.0074,
      trendBias: 0.0008,
      seed: 1490,
    },
    {
      symbol: "MQG.AX",
      name: "Macquarie Group Limited",
      market: "APAC",
      exchange: "ASX - FIN",
      sector: "Global Infrastructure Bank",
      currency: "AUD",
      price: 229.4,
      volatility: 0.0086,
      trendBias: 0.0009,
      seed: 1491,
    },
    {
      symbol: "D05.SI",
      name: "DBS Group Holdings Ltd",
      market: "APAC",
      exchange: "SGX - FIN",
      sector: "ASEAN Institutional Bank",
      currency: "SGD",
      price: 42.6,
      volatility: 0.0072,
      trendBias: 0.0009,
      seed: 1492,
    },

    // Global FX & Commodities - 5
    {
      symbol: "EUR/USD",
      name: "Euro / US Dollar",
      market: "FX",
      exchange: "FX SPOT",
      sector: "G10 Major FX",
      currency: "USD",
      price: 1.0854,
      volatility: 0.0028,
      trendBias: 0.0002,
      seed: 1515,
    },
    {
      symbol: "GBP/USD",
      name: "British Pound / US Dollar",
      market: "FX",
      exchange: "FX SPOT",
      sector: "G10 Major FX",
      currency: "USD",
      price: 1.2704,
      volatility: 0.0031,
      trendBias: 0.0003,
      seed: 1529,
    },
    {
      symbol: "USD/JPY",
      name: "US Dollar / Japanese Yen",
      market: "FX",
      exchange: "FX SPOT",
      sector: "G10 Major FX",
      currency: "JPY",
      price: 153.42,
      volatility: 0.0036,
      trendBias: -0.0002,
      seed: 1543,
    },
    {
      symbol: "XAU/USD",
      name: "Gold Spot (Troy Oz)",
      market: "FX",
      exchange: "COMEX - SPOT",
      sector: "Precious Metals",
      currency: "USD",
      price: 2648.5,
      volatility: 0.0068,
      trendBias: 0.001,
      seed: 1557,
    },
    {
      symbol: "WTI",
      name: "WTI Crude Oil Futures",
      market: "FX",
      exchange: "NYMEX - CMDTY",
      sector: "Energy Commodities",
      currency: "USD",
      price: 69.42,
      volatility: 0.0135,
      trendBias: -0.0007,
      seed: 1571,
    },
    {
      symbol: "^GSPC",
      name: "S&P 500 Index",
      market: "FX",
      exchange: "US BENCHMARK",
      sector: "Global Equity Index",
      currency: "USD",
      price: 5998.7,
      volatility: 0.0056,
      trendBias: 0.0008,
      seed: 1572,
    },
    {
      symbol: "^DJI",
      name: "Dow Jones Industrial Average",
      market: "FX",
      exchange: "US BENCHMARK",
      sector: "Global Equity Index",
      currency: "USD",
      price: 44722.0,
      volatility: 0.0054,
      trendBias: 0.0007,
      seed: 1573,
    },
    {
      symbol: "^IXIC",
      name: "NASDAQ Composite Index",
      market: "FX",
      exchange: "US BENCHMARK",
      sector: "Global Equity Index",
      currency: "USD",
      price: 19060.5,
      volatility: 0.0074,
      trendBias: 0.0009,
      seed: 1574,
    },
    {
      symbol: "^FTSE",
      name: "FTSE 100 Index",
      market: "FX",
      exchange: "LSE BENCHMARK",
      sector: "Global Equity Index",
      currency: "GBP",
      price: 8275.4,
      volatility: 0.0058,
      trendBias: 0.0004,
      seed: 1575,
    },
    {
      symbol: "^GDAXI",
      name: "DAX 40 Performance Index",
      market: "FX",
      exchange: "XETRA BENCHMARK",
      sector: "Global Equity Index",
      currency: "EUR",
      price: 19260.0,
      volatility: 0.0066,
      trendBias: 0.0006,
      seed: 1576,
    },
    {
      symbol: "^N225",
      name: "Nikkei 225 Index",
      market: "FX",
      exchange: "TSE BENCHMARK",
      sector: "Global Equity Index",
      currency: "JPY",
      price: 38340.0,
      volatility: 0.0085,
      trendBias: 0.0006,
      seed: 1577,
    },
    {
      symbol: "^TNX",
      name: "US 10Y Treasury Yield (%)",
      market: "FX",
      exchange: "US TREASURY",
      sector: "Sovereign Rates",
      currency: "USD",
      price: 4.26,
      volatility: 0.011,
      trendBias: 0.0001,
      seed: 1578,
    },
    {
      symbol: "DX-Y.NYB",
      name: "US Dollar Index (DXY)",
      market: "FX",
      exchange: "ICE FX INDEX",
      sector: "Reserve Currency Basket",
      currency: "USD",
      price: 106.15,
      volatility: 0.0038,
      trendBias: 0.0002,
      seed: 1579,
    },
    {
      symbol: "XAG/USD",
      name: "Silver Futures Spot",
      market: "FX",
      exchange: "COMEX - CMDTY",
      sector: "Precious Metals",
      currency: "USD",
      price: 30.85,
      volatility: 0.012,
      trendBias: 0.0007,
      seed: 1580,
    },
    {
      symbol: "BRENT",
      name: "Brent Crude Oil Futures",
      market: "FX",
      exchange: "ICE - CMDTY",
      sector: "Energy Commodities",
      currency: "USD",
      price: 73.15,
      volatility: 0.013,
      trendBias: -0.0005,
      seed: 1581,
    },

    // Digital Assets (USD) - 5
    {
      symbol: "BTC-USD",
      name: "Bitcoin",
      market: "CRYPTO",
      exchange: "24/7 SPOT",
      sector: "Layer-1 Digital Gold",
      currency: "USD",
      price: 94250.0,
      volatility: 0.0175,
      trendBias: 0.0021,
      seed: 1616,
    },
    {
      symbol: "ETH-USD",
      name: "Ethereum",
      market: "CRYPTO",
      exchange: "24/7 SPOT",
      sector: "Smart Contract L1",
      currency: "USD",
      price: 3380.4,
      volatility: 0.0195,
      trendBias: 0.0016,
      seed: 1630,
    },
    {
      symbol: "SOL-USD",
      name: "Solana",
      market: "CRYPTO",
      exchange: "24/7 SPOT",
      sector: "High-Throughput L1",
      currency: "USD",
      price: 238.15,
      volatility: 0.024,
      trendBias: 0.0024,
      seed: 1644,
    },
    {
      symbol: "BNB-USD",
      name: "BNB",
      market: "CRYPTO",
      exchange: "24/7 SPOT",
      sector: "Exchange Ecosystem",
      currency: "USD",
      price: 642.8,
      volatility: 0.0155,
      trendBias: 0.0011,
      seed: 1658,
    },
    {
      symbol: "XRP-USD",
      name: "XRP",
      market: "CRYPTO",
      exchange: "24/7 SPOT",
      sector: "Cross-Border Settlement",
      currency: "USD",
      price: 1.482,
      volatility: 0.022,
      trendBias: 0.0018,
      seed: 1672,
    },
    {
      symbol: "COIN",
      name: "Coinbase Global, Inc.",
      market: "CRYPTO",
      exchange: "NASDAQ - INST",
      sector: "Institutional Crypto Custody",
      currency: "USD",
      price: 304.2,
      volatility: 0.025,
      trendBias: 0.002,
      seed: 1673,
    },
    {
      symbol: "IBIT",
      name: "iShares Bitcoin Trust ETF",
      market: "CRYPTO",
      exchange: "NASDAQ - ETF",
      sector: "BlackRock Spot BTC ETF",
      currency: "USD",
      price: 53.6,
      volatility: 0.018,
      trendBias: 0.0021,
      seed: 1674,
    },
    {
      symbol: "MSTR",
      name: "Strategy (MicroStrategy)",
      market: "CRYPTO",
      exchange: "NASDAQ - INST",
      sector: "Bitcoin Treasury Proxy",
      currency: "USD",
      price: 389.5,
      volatility: 0.031,
      trendBias: 0.0025,
      seed: 1675,
    },
    {
      symbol: "ADA-USD",
      name: "Cardano",
      market: "CRYPTO",
      exchange: "24/7 SPOT",
      sector: "Proof-of-Stake L1",
      currency: "USD",
      price: 0.985,
      volatility: 0.023,
      trendBias: 0.0016,
      seed: 1676,
    },
    {
      symbol: "LINK-USD",
      name: "Chainlink",
      market: "CRYPTO",
      exchange: "24/7 SPOT",
      sector: "Institutional Oracles & CCIP",
      currency: "USD",
      price: 17.85,
      volatility: 0.021,
      trendBias: 0.0017,
      seed: 1677,
    },
  ];

  return specs.map((s) => ({
    symbol: s.symbol,
    name: s.name,
    market: s.market,
    exchange: s.exchange,
    sector: s.sector,
    currency: s.currency,
    candles: generateRealisticCandles({
      seed: s.seed,
      targetEndPrice: s.price,
      volatility: s.volatility,
      trendBias: s.trendBias,
      count: 60,
    }),
  }));
}

function buildInitialPortfolios(): Record<MarketType, MarketPortfolio> {
  return {
    US: {
      cash: 100000,
      initialCash: 100000,
      positions: [
        { symbol: "NVDA", market: "US", qty: 85, avgPrice: 139.4 },
        { symbol: "MSFT", market: "US", qty: 22, avgPrice: 416.5 },
      ],
      orders: [
        {
          id: "ORD-US-1024",
          symbol: "NVDA",
          market: "US",
          side: "BUY",
          qty: 85,
          price: 139.4,
          total: 11849.0,
          status: "FILLED",
          executedAt: "2026-11-26T14:30:00.000Z",
        },
        {
          id: "ORD-US-1025",
          symbol: "MSFT",
          market: "US",
          side: "BUY",
          qty: 22,
          price: 416.5,
          total: 9163.0,
          status: "FILLED",
          executedAt: "2026-11-26T16:15:00.000Z",
        },
      ],
    },
    EU: {
      cash: 90000,
      initialCash: 90000,
      positions: [
        { symbol: "ASML", market: "EU", qty: 20, avgPrice: 664.5 },
        { symbol: "SAP", market: "EU", qty: 45, avgPrice: 218.2 },
      ],
      orders: [
        {
          id: "ORD-EU-2041",
          symbol: "ASML",
          market: "EU",
          side: "BUY",
          qty: 20,
          price: 664.5,
          total: 13290.0,
          status: "FILLED",
          executedAt: "2026-11-26T08:45:00.000Z",
        },
        {
          id: "ORD-EU-2042",
          symbol: "SAP",
          market: "EU",
          side: "BUY",
          qty: 45,
          price: 218.2,
          total: 9819.0,
          status: "FILLED",
          executedAt: "2026-11-26T10:20:00.000Z",
        },
      ],
    },
    UK: {
      cash: 80000,
      initialCash: 80000,
      positions: [
        { symbol: "AZN.L", market: "UK", qty: 120, avgPrice: 101.5 },
        { symbol: "SHEL.L", market: "UK", qty: 350, avgPrice: 25.4 },
      ],
      orders: [
        {
          id: "ORD-UK-3011",
          symbol: "AZN.L",
          market: "UK",
          side: "BUY",
          qty: 120,
          price: 101.5,
          total: 12180.0,
          status: "FILLED",
          executedAt: "2026-11-26T09:15:00.000Z",
        },
      ],
    },
    APAC: {
      cash: 100000,
      initialCash: 100000,
      positions: [
        { symbol: "7203.T", market: "APAC", qty: 180, avgPrice: 2610 },
        { symbol: "TSM", market: "APAC", qty: 30, avgPrice: 185.5 },
      ],
      orders: [
        {
          id: "ORD-APAC-4012",
          symbol: "7203.T",
          market: "APAC",
          side: "BUY",
          qty: 180,
          price: 2610,
          total: 469800,
          status: "FILLED",
          executedAt: "2026-11-26T01:30:00.000Z",
        },
      ],
    },
    FX: {
      cash: 100000,
      initialCash: 100000,
      positions: [
        { symbol: "XAU/USD", market: "FX", qty: 5, avgPrice: 2615.0 },
        { symbol: "EUR/USD", market: "FX", qty: 10000, avgPrice: 1.0812 },
      ],
      orders: [
        {
          id: "ORD-FX-5018",
          symbol: "XAU/USD",
          market: "FX",
          side: "BUY",
          qty: 5,
          price: 2615.0,
          total: 13075.0,
          status: "FILLED",
          executedAt: "2026-11-26T12:00:00.000Z",
        },
      ],
    },
    CRYPTO: {
      cash: 100000,
      initialCash: 100000,
      positions: [
        { symbol: "ETH-USD", market: "CRYPTO", qty: 4, avgPrice: 3250.0 },
        { symbol: "SOL-USD", market: "CRYPTO", qty: 40, avgPrice: 224.5 },
      ],
      orders: [
        {
          id: "ORD-CRYPTO-6021",
          symbol: "ETH-USD",
          market: "CRYPTO",
          side: "BUY",
          qty: 4,
          price: 3250.0,
          total: 13000.0,
          status: "FILLED",
          executedAt: "2026-11-26T15:10:00.000Z",
        },
      ],
    },
  };
}

function createInitialStore(): ConnectLnStore {
  return {
    users: [
      {
        id: "usr-admin-1",
        name: "Alex Morgan (Desk Admin)",
        email: "admin@connectln.app",
        password: "password123",
        initials: "AM",
        role: "ConnectLn World Markets Desk",
        createdAt: "2026-11-26T09:00:00.000Z",
      },
    ],
    tickers: buildSeedTickers(),
    portfolios: buildInitialPortfolios(),
    telegramLogs: [
      {
        id: "TG-9001",
        symbol: "AAPL",
        market: "US",
        message:
          "AAPL bullish EMA(20) crossover confirmed. AI Target UP (81.7% conf).",
        chatId: "@connectln_signals_desk",
        status: "DISPATCHED",
        createdAt: "2026-11-26T18:10:00.000Z",
      },
      {
        id: "TG-9002",
        symbol: "ASML",
        market: "EU",
        message:
          "ASML holding support above €675.00 with rising RSI momentum.",
        chatId: "@connectln_signals_desk",
        status: "DISPATCHED",
        createdAt: "2026-11-26T17:40:00.000Z",
      },
      {
        id: "TG-9003",
        symbol: "BTC-USD",
        market: "CRYPTO",
        message:
          "BTC-USD breakout momentum holding above $93,500 on 24/7 spot desk.",
        chatId: "@connectln_signals_desk",
        status: "DISPATCHED",
        createdAt: "2026-11-26T17:15:00.000Z",
      },
    ],
    settings: {
      telegramBotToken: "7481920312:AAH-ConnectLn-QuantDesk-Token",
      telegramChatId: "@connectln_signals_desk",
      defaultMarket: "US",
      baseCurrency: "USD",
      dataFeedProvider: "yahoo",
      marketApiKey: "",
      rsiOversold: 30,
      rsiOverbought: 70,
      riskPerTradePct: 2.0,
      confidenceThreshold: 72,
      autoSyncEnabled: true,
    },
    notifications: [
      {
        id: "NOTIF-1",
        title: "AAPL AI Directional Target: UP",
        detail: "Model confidence reached 81.7% on 15m timeframe.",
        type: "signal",
        createdAt: "2026-11-26T18:15:00.000Z",
        read: false,
      },
      {
        id: "NOTIF-2",
        title: "Telegram Dispatch Confirmed",
        detail: "Alert broadcast to @connectln_signals_desk.",
        type: "telegram",
        createdAt: "2026-11-26T18:10:00.000Z",
        read: false,
      },
      {
        id: "NOTIF-3",
        title: "World Desks Synchronized",
        detail:
          "80+ institutional instruments, global banks, exchanges & benchmarks across US, EU, UK, APAC, FX & Crypto desks ready.",
        type: "sync",
        createdAt: "2026-11-26T17:45:00.000Z",
        read: true,
      },
    ],
  };
}

function migrateStore(parsed: ConnectLnStore): {
  store: ConnectLnStore;
  changed: boolean;
} {
  let changed = false;
  const defaults = createInitialStore();

  // Migrate settings fields
  const rawSettings = (parsed.settings ?? {}) as unknown as Record<
    string,
    unknown
  >;
  if (!isValidMarket(rawSettings.defaultMarket)) {
    parsed.settings.defaultMarket =
      rawSettings.defaultMarket === "GLOBAL" ? "EU" : "US";
    changed = true;
  }
  if (!isValidBaseCurrency(rawSettings.baseCurrency)) {
    parsed.settings.baseCurrency = "USD";
    changed = true;
  }
  if (
    rawSettings.dataFeedProvider !== "yahoo" &&
    rawSettings.dataFeedProvider !== "simulated" &&
    rawSettings.dataFeedProvider !== "twelvedata" &&
    rawSettings.dataFeedProvider !== "finnhub" &&
    rawSettings.dataFeedProvider !== "alphavantage"
  ) {
    parsed.settings.dataFeedProvider = "yahoo";
    changed = true;
  }
  if (typeof rawSettings.marketApiKey !== "string") {
    parsed.settings.marketApiKey = "";
    changed = true;
  }

  // Migrate tickers (fix legacy GLOBAL market -> EU, backfill currency, add missing world tickers)
  const seedBySymbol = new Map(defaults.tickers.map((t) => [t.symbol, t]));
  const existingSymbols = new Set<string>();
  parsed.tickers = parsed.tickers.map((t) => {
    const rawMarket = t.market as string;
    let next = t;
    if (rawMarket === "GLOBAL") {
      next = { ...next, market: "EU" };
      changed = true;
    }
    const seedMatch = seedBySymbol.get(next.symbol);
    if (!next.currency) {
      next = {
        ...next,
        currency: seedMatch?.currency ?? (next.market === "EU" ? "EUR" : "USD"),
      };
      changed = true;
    }
    existingSymbols.add(next.symbol);
    return next;
  });

  for (const seedTicker of defaults.tickers) {
    if (!existingSymbols.has(seedTicker.symbol)) {
      parsed.tickers.push(seedTicker);
      changed = true;
    }
  }

  // Migrate portfolios for all 6 MarketType keys
  const rawPortfolios = (parsed.portfolios ?? {}) as Record<
    string,
    MarketPortfolio
  >;
  const nextPortfolios = {} as Record<MarketType, MarketPortfolio>;
  for (const m of MARKET_LIST) {
    if (rawPortfolios[m]) {
      nextPortfolios[m] = rawPortfolios[m];
    } else if (m === "EU" && rawPortfolios.GLOBAL) {
      nextPortfolios[m] = {
        ...rawPortfolios.GLOBAL,
        positions: rawPortfolios.GLOBAL.positions.map((p) => ({
          ...p,
          market: "EU",
        })),
        orders: rawPortfolios.GLOBAL.orders.map((o) => ({
          ...o,
          market: "EU",
        })),
      };
      changed = true;
    } else {
      nextPortfolios[m] = defaults.portfolios[m];
      changed = true;
    }
  }
  parsed.portfolios = nextPortfolios;

  return { store: parsed, changed };
}

function resolveStorePath(): string {
  const workspaceDir = path.join(process.cwd(), ".data");
  try {
    if (!fs.existsSync(workspaceDir)) {
      fs.mkdirSync(workspaceDir, { recursive: true });
    }
    const probeFile = path.join(workspaceDir, ".write-probe");
    fs.writeFileSync(probeFile, "ok", "utf8");
    fs.unlinkSync(probeFile);
    return path.join(workspaceDir, "connectln-markets.json");
  } catch {
    return path.join(os.tmpdir(), "connectln-markets.json");
  }
}

let cachedPath: string | null = null;

function getStorePath(): string {
  if (!cachedPath) {
    cachedPath = resolveStorePath();
  }
  return cachedPath;
}

export function readStore(): ConnectLnStore {
  const filePath = getStorePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as ConnectLnStore;
      if (
        parsed &&
        Array.isArray(parsed.tickers) &&
        parsed.tickers.length > 0 &&
        parsed.portfolios
      ) {
        const { store, changed } = migrateStore(parsed);
        if (changed) {
          writeStore(store);
        }
        return store;
      }
    }
  } catch {
    // Re-seed below if corrupt or missing
  }
  const initial = createInitialStore();
  writeStore(initial);
  return initial;
}

export function writeStore(store: ConnectLnStore): void {
  const filePath = getStorePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(store, null, 2), "utf8");
  } catch {
    const fallback = path.join(os.tmpdir(), "connectln-markets.json");
    cachedPath = fallback;
    fs.writeFileSync(fallback, JSON.stringify(store, null, 2), "utf8");
  }
}

export function updateStore(
  mutator: (store: ConnectLnStore) => ConnectLnStore | void
): ConnectLnStore {
  const store = readStore();
  const next = mutator(store) ?? store;
  writeStore(next);
  return next;
}
