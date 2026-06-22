/* ============================================================================
 * data.js — Dummy data layer for the FinSight prototype
 * ----------------------------------------------------------------------------
 * Everything here is FAKE / illustrative. No live broker connection.
 * In production this layer is replaced by FastAPI endpoints that pull from
 * broker APIs (Kite, Upstox, Angel One, Dhan) + CAS upload for mutual funds.
 * Analysis is framed as INFORMATION / ANALYTICS, never as buy/sell advice.
 * ========================================================================== */

// --- Seeded PRNG (mulberry32) so charts look the same on every reload ---------
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Generate ~180 trading days of OHLC candles ending "today" ---------------
const TODAY = new Date("2026-06-19T00:00:00"); // last trading session (Fri)
const NUM_CANDLES = 180;

function generateCandles(seed, startPrice, driftPerDay, dailyVol) {
  const rng = makeRng(seed);
  const candles = [];
  let prevClose = startPrice;

  // Walk dates backwards over business days, then reverse to ascending order.
  const dates = [];
  const cursor = new Date(TODAY);
  while (dates.length < NUM_CANDLES) {
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) dates.unshift(new Date(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < dates.length; i++) {
    const d = dates[i];
    const open = prevClose;
    // mean-reverting-ish noise + gentle drift
    const shock = (rng() - 0.5) * 2 * dailyVol;
    const close = Math.max(1, open * (1 + driftPerDay + shock));
    const intradayRange = open * dailyVol * (0.6 + rng() * 1.4);
    const high = Math.max(open, close) + rng() * intradayRange;
    const low = Math.min(open, close) - rng() * intradayRange;
    const volume = Math.round((0.8 + rng() * 0.9) * 1_500_000);

    candles.push({
      time: d.toISOString().slice(0, 10),
      open: +open.toFixed(2),
      high: +high.toFixed(2),
      low: +Math.max(1, low).toFixed(2),
      close: +close.toFixed(2),
      volume,
    });
    prevClose = close;
  }
  return candles;
}

// --- Stock universe (5 holdings) ---------------------------------------------
// Each gets a deterministic candle series; LTP is derived from last close.
const STOCKS = {
  RELIANCE: {
    symbol: "RELIANCE",
    name: "Reliance Industries",
    exchange: "NSE",
    sector: "Energy / Conglomerate",
    cap: "Large",
    candles: generateCandles(101, 2520, 0.0011, 0.014),
    fundamentals: {
      marketCap: "₹19.6L Cr",
      pe: 27.4,
      pb: 2.3,
      roe: 9.1,
      debtToEquity: 0.41,
      revenueGrowthYoY: 11.2,
      profitGrowthYoY: 8.7,
      dividendYield: 0.4,
    },
    technicals: {
      rsi: 58.2,
      ma50Above200: true,
      trend: "Uptrend",
      support: 2780,
      resistance: 3010,
      volSignal: "Above-average",
    },
    scores: { fundamental: 74, technical: 66, sentiment: 61 },
    signal: "Stable",
    aiSummary:
      "Fundamentals remain solid with steady revenue growth and moderate leverage. Technicals show a constructive uptrend (50-DMA above 200-DMA) with RSI in neutral-bullish territory. News flow this period is mixed-to-positive, led by retail and Jio expansion chatter. No single factor flags elevated downside risk in the data shown.",
    news: [
      { t: "Jio reports steady subscriber additions; ARPU inches up", src: "Mint", sentiment: "positive", mins: 42 },
      { t: "Retail arm expands quick-commerce footprint to 5 new cities", src: "ET", sentiment: "positive", mins: 180 },
      { t: "Brent crude volatility weighs on O2C margin outlook", src: "Reuters", sentiment: "negative", mins: 360 },
      { t: "Analysts split on capex pace for new energy business", src: "BQ", sentiment: "neutral", mins: 700 },
    ],
  },

  HDFCBANK: {
    symbol: "HDFCBANK",
    name: "HDFC Bank",
    exchange: "NSE",
    sector: "Financials / Banking",
    cap: "Large",
    candles: generateCandles(202, 1480, 0.0009, 0.012),
    fundamentals: {
      marketCap: "₹12.8L Cr",
      pe: 19.1,
      pb: 2.8,
      roe: 16.4,
      debtToEquity: null, // N/A for banks
      revenueGrowthYoY: 14.6,
      profitGrowthYoY: 12.1,
      dividendYield: 1.1,
    },
    technicals: {
      rsi: 61.5,
      ma50Above200: true,
      trend: "Uptrend",
      support: 1610,
      resistance: 1720,
      volSignal: "Average",
    },
    scores: { fundamental: 81, technical: 70, sentiment: 68 },
    signal: "Strong",
    aiSummary:
      "High-quality franchise with strong ROE and improving NIM commentary. Post-merger deposit growth is the key monitorable. Technical structure is healthy with price above key moving averages. Sentiment skews positive on stable asset quality. Data does not surface near-term downside triggers.",
    news: [
      { t: "Deposit growth outpaces credit growth in latest update", src: "ET", sentiment: "positive", mins: 90 },
      { t: "Asset quality stable; GNPA holds near multi-quarter low", src: "Mint", sentiment: "positive", mins: 220 },
      { t: "Street watches NIM trajectory post merger integration", src: "BQ", sentiment: "neutral", mins: 480 },
    ],
  },

  INFY: {
    symbol: "INFY",
    name: "Infosys",
    exchange: "NSE",
    sector: "Information Technology",
    cap: "Large",
    candles: generateCandles(303, 1610, -0.0004, 0.016),
    fundamentals: {
      marketCap: "₹6.4L Cr",
      pe: 23.8,
      pb: 7.1,
      roe: 29.6,
      debtToEquity: 0.09,
      revenueGrowthYoY: 4.1,
      profitGrowthYoY: 2.3,
      dividendYield: 2.6,
    },
    technicals: {
      rsi: 41.7,
      ma50Above200: false,
      trend: "Sideways-to-weak",
      support: 1490,
      resistance: 1605,
      volSignal: "Elevated",
    },
    scores: { fundamental: 69, technical: 44, sentiment: 38 },
    signal: "Caution",
    aiSummary:
      "Balance sheet remains strong (high ROE, near-zero debt), but growth has decelerated amid soft discretionary IT spend. Technicals have weakened: 50-DMA has slipped below the 200-DMA and RSI is below the midline. News sentiment is negative this period on guidance-cut concerns. Multiple momentum and sentiment signals have turned soft — worth monitoring.",
    news: [
      { t: "Management flags cautious near-term discretionary spend", src: "Reuters", sentiment: "negative", mins: 55 },
      { t: "Large deal TCV healthy but revenue conversion lags", src: "ET", sentiment: "negative", mins: 200 },
      { t: "Brokerage trims FY estimates on margin pressure", src: "BQ", sentiment: "negative", mins: 410 },
      { t: "New AI services unit launched for BFSI clients", src: "Mint", sentiment: "positive", mins: 900 },
    ],
  },

  TATAMOTORS: {
    symbol: "TATAMOTORS",
    name: "Tata Motors",
    exchange: "NSE",
    sector: "Automobiles",
    cap: "Large",
    candles: generateCandles(404, 760, 0.0018, 0.022),
    fundamentals: {
      marketCap: "₹3.6L Cr",
      pe: 11.2,
      pb: 3.0,
      roe: 21.8,
      debtToEquity: 0.78,
      revenueGrowthYoY: 17.4,
      profitGrowthYoY: 31.5,
      dividendYield: 0.6,
    },
    technicals: {
      rsi: 67.9,
      ma50Above200: true,
      trend: "Strong uptrend",
      support: 930,
      resistance: 1015,
      volSignal: "High",
    },
    scores: { fundamental: 72, technical: 78, sentiment: 64 },
    signal: "Stable",
    aiSummary:
      "Strong earnings momentum driven by JLR mix and domestic CV recovery; deleveraging is progressing. Technicals are firmly bullish but RSI is approaching overbought, implying higher volatility. Sentiment is constructive. The main monitorable in the data is valuation re-rating versus an elevated RSI.",
    news: [
      { t: "JLR margin guidance reiterated; mix improves", src: "Reuters", sentiment: "positive", mins: 120 },
      { t: "Domestic CV volumes recover on infra demand", src: "ET", sentiment: "positive", mins: 300 },
      { t: "EV unit fundraise talks continue", src: "Mint", sentiment: "neutral", mins: 640 },
    ],
  },

  PERSISTENT: {
    symbol: "PERSISTENT",
    name: "Persistent Systems",
    exchange: "NSE",
    sector: "Information Technology (Mid)",
    cap: "Mid",
    candles: generateCandles(505, 4900, 0.0014, 0.024),
    fundamentals: {
      marketCap: "₹0.9L Cr",
      pe: 58.3,
      pb: 13.4,
      roe: 24.1,
      debtToEquity: 0.05,
      revenueGrowthYoY: 19.8,
      profitGrowthYoY: 22.0,
      dividendYield: 0.7,
    },
    technicals: {
      rsi: 63.0,
      ma50Above200: true,
      trend: "Uptrend",
      support: 5380,
      resistance: 5820,
      volSignal: "Elevated",
    },
    scores: { fundamental: 67, technical: 71, sentiment: 70 },
    signal: "Stable",
    aiSummary:
      "Mid-cap IT outperformer with industry-leading growth and clean balance sheet, but valuation is rich (PE well above large-cap peers), which raises drawdown sensitivity to any growth miss. Technicals remain in an uptrend with positive sentiment. The key data flag is premium valuation versus growth durability.",
    news: [
      { t: "Beats estimates; raises medium-term growth ambition", src: "BQ", sentiment: "positive", mins: 75 },
      { t: "New hyperscaler partnership expands cloud practice", src: "ET", sentiment: "positive", mins: 260 },
      { t: "Rich valuation prompts some profit-taking caution", src: "Mint", sentiment: "negative", mins: 520 },
    ],
  },
};

// --- Holdings (what the user "owns") -----------------------------------------
// avgPrice is the buy price; LTP is derived from the last candle close.
// heldDays drives tax classification: >365 = LTCG, else STCG (Indian equity).
const HOLDINGS = [
  { symbol: "RELIANCE", qty: 50, avgPrice: 2450, heldDays: 512 },
  { symbol: "HDFCBANK", qty: 80, avgPrice: 1520, heldDays: 430 },
  { symbol: "INFY", qty: 120, avgPrice: 1760, heldDays: 196 }, // STCG + in loss → harvest candidate
  { symbol: "TATAMOTORS", qty: 200, avgPrice: 720, heldDays: 88 }, // STCG, big gain
  { symbol: "PERSISTENT", qty: 30, avgPrice: 4800, heldDays: 615 },
];

// --- Realized trades this financial year (for the Tax surface) ---------------
const REALIZED_TRADES = [
  { symbol: "TCS", qty: 15, buy: "2025-12-02", sell: "2026-04-18", pnl: 12400, term: "STCG" },
  { symbol: "WIPRO", qty: 90, buy: "2026-01-20", sell: "2026-05-09", pnl: -3200, term: "STCG" },
  { symbol: "ITC", qty: 220, buy: "2024-11-11", sell: "2026-05-30", pnl: 28600, term: "LTCG" },
  { symbol: "COALINDIA", qty: 100, buy: "2024-08-05", sell: "2026-06-02", pnl: 17850, term: "LTCG" },
];

// --- Sample alerts (for the Alerts surface) ----------------------------------
const ALERTS = [
  { id: 1, symbol: "INFY", type: "Signal", cond: "Composite score drops below 50", status: "Triggered", when: "2h ago", tone: "negative" },
  { id: 2, symbol: "TATAMOTORS", type: "Price", cond: "LTP crosses ₹1,015 (resistance)", status: "Active", when: "—", tone: "neutral" },
  { id: 3, symbol: "RELIANCE", type: "News", cond: "High-impact negative headline detected", status: "Active", when: "—", tone: "neutral" },
  { id: 4, symbol: "HDFCBANK", type: "Price", cond: "LTP falls below ₹1,610 (support)", status: "Active", when: "—", tone: "neutral" },
  { id: 5, symbol: "PERSISTENT", type: "Signal", cond: "RSI crosses above 70 (overbought)", status: "Triggered", when: "1d ago", tone: "warning" },
];

// --- Corporate actions / earnings calendar (for holdings) --------------------
// Dates relative to "today" = 2026-06-21. Mix of this-week and upcoming.
const EVENTS = [
  { symbol: "INFY", type: "Dividend", date: "2026-06-25", detail: "Final dividend ₹21 · ex-date" },
  { symbol: "PERSISTENT", type: "Dividend", date: "2026-07-03", detail: "Interim dividend ₹15 · ex-date" },
  { symbol: "RELIANCE", type: "Dividend", date: "2026-07-09", detail: "Dividend ₹10 · ex-date" },
  { symbol: "INFY", type: "Results", date: "2026-07-16", detail: "Q1 FY27 earnings" },
  { symbol: "RELIANCE", type: "Results", date: "2026-07-18", detail: "Q1 FY27 earnings" },
  { symbol: "HDFCBANK", type: "Results", date: "2026-07-19", detail: "Q1 FY27 earnings" },
  { symbol: "PERSISTENT", type: "Results", date: "2026-07-21", detail: "Q1 FY27 earnings" },
  { symbol: "TATAMOTORS", type: "Results", date: "2026-07-24", detail: "Q1 FY27 earnings" },
  { symbol: "HDFCBANK", type: "Dividend", date: "2026-07-25", detail: "Dividend ₹19.50 · ex-date" },
  { symbol: "TATAMOTORS", type: "Dividend", date: "2026-07-30", detail: "Dividend ₹6 · ex-date" },
  { symbol: "TATAMOTORS", type: "AGM", date: "2026-08-05", detail: "Annual general meeting" },
  { symbol: "RELIANCE", type: "AGM", date: "2026-08-29", detail: "Annual general meeting" },
];

// --- Target allocation (% of holdings) — drives the rebalancing assistant -----
const TARGET_ALLOCATION = {
  RELIANCE: 20, HDFCBANK: 20, INFY: 15, TATAMOTORS: 25, PERSISTENT: 20,
};

// --- Subscription plans (conversion surface) ---------------------------------
const PLANS = [
  {
    name: "Free", price: 0, tagline: "Get started",
    features: ["1 broker connection", "Equity candlestick charts", "Holdings & P&L dashboard", "3 watchlist alerts", "Daily news digest"],
    cta: "Current plan", highlight: false,
  },
  {
    name: "Pro", price: 499, tagline: "For active investors", badge: "Most popular",
    features: ["Everything in Free", "All brokers + mutual funds (CAS)", "Unlimited AI analysis", "Full screener & news-impact", "Real-time price/news/signal alerts", "Tax loss-harvesting"],
    cta: "Upgrade to Pro", highlight: true,
  },
  {
    name: "Pro+", price: 999, tagline: "For serious portfolios",
    features: ["Everything in Pro", "Portfolio attribution & risk", "F&O / options analytics", "Priority AI + API access", "Family / multi-account view"],
    cta: "Upgrade to Pro+", highlight: false,
  },
];

const AVAILABLE_CASH = 184500; // ₹ idle balance for the "deploy" panel

// --- Watchlist universe (NOT held) — powers the screener / idle-cash page ----
// Static snapshot fields only; no candle series needed for the table view.
const WATCHLIST = [
  {
    symbol: "ICICIBANK", name: "ICICI Bank", sector: "Financials", cap: "Large",
    price: 1248.6, dayChg: 1.42, marketCap: "₹8.8L Cr", pe: 18.2, roe: 17.9,
    revGrowthYoY: 16.1, scores: { fundamental: 83, technical: 74, sentiment: 71 }, signal: "Strong",
  },
  {
    symbol: "LT", name: "Larsen & Toubro", sector: "Capital Goods", cap: "Large",
    price: 3612.4, dayChg: 0.88, marketCap: "₹4.9L Cr", pe: 33.1, roe: 15.2,
    revGrowthYoY: 18.9, scores: { fundamental: 79, technical: 72, sentiment: 66 }, signal: "Strong",
  },
  {
    symbol: "SUNPHARMA", name: "Sun Pharmaceutical", sector: "Healthcare", cap: "Large",
    price: 1684.0, dayChg: -0.34, marketCap: "₹4.0L Cr", pe: 36.5, roe: 16.8,
    revGrowthYoY: 10.4, scores: { fundamental: 75, technical: 61, sentiment: 64 }, signal: "Stable",
  },
  {
    symbol: "DMART", name: "Avenue Supermarts", sector: "Consumer Retail", cap: "Large",
    price: 4392.8, dayChg: -1.12, marketCap: "₹2.8L Cr", pe: 84.2, roe: 13.9,
    revGrowthYoY: 17.2, scores: { fundamental: 66, technical: 48, sentiment: 52 }, signal: "Caution",
  },
  {
    symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "Financials", cap: "Large",
    price: 7188.5, dayChg: 2.05, marketCap: "₹4.4L Cr", pe: 28.7, roe: 22.4,
    revGrowthYoY: 25.6, scores: { fundamental: 80, technical: 77, sentiment: 73 }, signal: "Strong",
  },
  {
    symbol: "POLYCAB", name: "Polycab India", sector: "Capital Goods (Mid)", cap: "Mid",
    price: 6940.0, dayChg: 1.31, marketCap: "₹1.0L Cr", pe: 42.0, roe: 21.1,
    revGrowthYoY: 24.8, scores: { fundamental: 72, technical: 70, sentiment: 68 }, signal: "Stable",
  },
  {
    symbol: "ZOMATO", name: "Eternal (Zomato)", sector: "Consumer Tech (Mid)", cap: "Mid",
    price: 238.4, dayChg: -2.36, marketCap: "₹2.1L Cr", pe: 312.0, roe: 4.2,
    revGrowthYoY: 64.0, scores: { fundamental: 58, technical: 45, sentiment: 49 }, signal: "Caution",
  },
];

// --- Derived helpers ---------------------------------------------------------
function ltpOf(symbol) {
  const c = STOCKS[symbol].candles;
  return c[c.length - 1].close;
}
function prevCloseOf(symbol) {
  const c = STOCKS[symbol].candles;
  return c[c.length - 2].close;
}

// --- Candle source for the Charts tab ----------------------------------------
// Demo stocks reuse their real seeded series (so charts agree with the rest of
// FinSight). Any other symbol gets a deterministic generated series keyed off its
// name — so every search populates. In PRODUCTION, replace candlesFor() with a
// call to the broker historical-data API (e.g. Kite) for true accuracy.
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function candlesFor(symbol) {
  const sym = symbol.toUpperCase();
  if (STOCKS[sym]) return STOCKS[sym].candles;
  const seed = hashSeed(sym);
  const rng = makeRng(seed);
  const base = 60 + rng() * 3800;       // plausible price band
  const drift = (rng() - 0.45) * 0.0022; // slight up/down bias
  const vol = 0.012 + rng() * 0.02;      // per-symbol volatility
  return generateCandles(seed, base, drift, vol);
}

const DATA = {
  STOCKS, HOLDINGS, WATCHLIST, AVAILABLE_CASH, REALIZED_TRADES, ALERTS, PLANS,
  EVENTS, TARGET_ALLOCATION,
  ltpOf, prevCloseOf, candlesFor,
};
