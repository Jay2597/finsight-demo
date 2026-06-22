/* charts.js — Self-contained advanced charts via KLineChart.
 * Any symbol loads (demo stocks use FinSight's real seeded series; others are
 * generated). Full TA: indicators (MA/EMA/BOLL/VOL/MACD/RSI/KDJ) + drawing
 * tools (trendline, horizontal, ray, Fibonacci). Data is illustrative in this
 * prototype; in production swap DATA.candlesFor() for the broker history API. */
(function () {
  "use strict";
  const D = window.D;
  const { inr, pct, cls, STOCKS } = D;

  const POPULAR = ["RELIANCE", "HDFCBANK", "INFY", "TATAMOTORS", "PERSISTENT", "ICICIBANK", "LT",
    "SUNPHARMA", "DMART", "BAJFINANCE", "POLYCAB", "ZOMATO", "TATAPOWER", "ITC", "SBIN", "TCS",
    "WIPRO", "AXISBANK", "MARUTI", "HINDUNILVR", "ADANIENT", "COALINDIA", "ONGC", "NTPC", "BHARTIARTL"];
  const CHIPS = D.ROWS.map((r) => r.symbol).concat(["TATAPOWER", "ITC", "SBIN"]);

  let chart = null;
  let current = "RELIANCE";
  const mainInds = {};   // name -> true
  const subInds = {};    // name -> paneId

  const DARK_STYLES = {
    grid: { horizontal: { color: "rgba(255,255,255,0.045)" }, vertical: { color: "rgba(255,255,255,0.045)" } },
    candle: {
      bar: { upColor: "#34d399", downColor: "#f4625a", noChangeColor: "#888",
        upBorderColor: "#34d399", downBorderColor: "#f4625a", upWickColor: "#34d399", downWickColor: "#f4625a" },
      priceMark: { last: { line: { color: "#f5a623" }, text: { color: "#1a1205", backgroundColor: "#f5a623" } } },
      tooltip: { text: { color: "#c2ccdc" } },
    },
    xAxis: { axisLine: { color: "rgba(255,255,255,0.1)" }, tickLine: { color: "rgba(255,255,255,0.1)" }, tickText: { color: "#8492a8" } },
    yAxis: { axisLine: { color: "rgba(255,255,255,0.1)" }, tickLine: { color: "rgba(255,255,255,0.1)" }, tickText: { color: "#8492a8" } },
    crosshair: { horizontal: { line: { color: "#8492a8" }, text: { backgroundColor: "#1b2438" } }, vertical: { line: { color: "#8492a8" }, text: { backgroundColor: "#1b2438" } } },
    indicator: { tooltip: { text: { color: "#c2ccdc" } }, lastValueMark: { text: { color: "#fff" } } },
  };

  function toKline(symbol) {
    return D.DATA.candlesFor(symbol).map((c) => ({
      timestamp: new Date(c.time).getTime(),
      open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume,
    }));
  }

  function updateQuote(symbol) {
    const data = D.DATA.candlesFor(symbol);
    const last = data[data.length - 1].close, prev = data[data.length - 2].close;
    const chg = ((last - prev) / prev) * 100;
    const meta = STOCKS[symbol];
    const isDemo = !!meta;
    document.getElementById("chart-id").innerHTML =
      `<span class="ci-sym">${symbol}</span><span class="ci-ex">NSE</span><span class="ci-tag ${isDemo ? "demo" : "sim"}">${isDemo ? "demo series" : "simulated"}</span>`;
    document.getElementById("chart-quote").innerHTML =
      `<span class="cq-name">${meta ? meta.name : symbol}</span><span class="cq-px">${inr(last)}</span><span class="cq-chg ${cls(chg)}">${pct(chg)}</span>`;
  }

  function loadSymbol(symbol) {
    current = symbol.toUpperCase();
    if (chart) chart.applyNewData(toKline(current));
    updateQuote(current);
    document.querySelectorAll("#chart-chips .csym").forEach((b) => b.classList.toggle("is-active", b.dataset.sym === current));
  }

  function toggleMain(name, btn) {
    if (mainInds[name]) { chart.removeIndicator("candle_pane", name); delete mainInds[name]; btn.classList.remove("on"); }
    else { chart.createIndicator(name, true, { id: "candle_pane" }); mainInds[name] = true; btn.classList.add("on"); }
  }
  function toggleSub(name, btn) {
    if (subInds[name]) { chart.removeIndicator(subInds[name], name); delete subInds[name]; btn.classList.remove("on"); }
    else { subInds[name] = chart.createIndicator(name, false); btn.classList.add("on"); }
  }

  function fail(msg) {
    const c = document.getElementById("kline");
    if (c) c.innerHTML = '<div class="tv-fallback">⚠ ' + msg + "</div>";
  }

  function initChart() {
    const el = document.getElementById("kline");
    if (!el) return;
    if (!window.klinecharts || typeof klinecharts.init !== "function") { fail("Charting library did not load."); return; }
    el.innerHTML = ""; // remove the "Loading charts…" placeholder so the chart shows
    try {
      chart = klinecharts.init(el);
      if (!chart) { fail("Chart could not initialise."); return; }
      try { chart.setStyles(DARK_STYLES); } catch (e) { /* styling is non-fatal */ }
      chart.applyNewData(toKline(current));
    } catch (e) {
      fail("Chart error: " + (e && e.message ? e.message : e));
      return;
    }
    // Default studies (non-fatal — a failing indicator must not blank the chart)
    try { chart.createIndicator("MA", true, { id: "candle_pane" }); mainInds.MA = true; const b = document.querySelector('[data-ind="MA"]'); if (b) b.classList.add("on"); } catch (e) {}
    try { subInds.VOL = chart.createIndicator("VOL", false); const b = document.querySelector('[data-ind="VOL"]'); if (b) b.classList.add("on"); } catch (e) {}
    updateQuote(current);
  }

  // Load the locally-bundled library (works offline); fall back to CDN if missing.
  function loadKline(cb) {
    if (window.klinecharts) return cb();
    const existing = document.getElementById("kline-lib");
    if (existing) { existing.addEventListener("load", cb); return; }
    const add = (src, onerr) => {
      const s = document.createElement("script");
      s.id = "kline-lib"; s.src = src; s.onload = cb; s.onerror = onerr;
      document.head.appendChild(s);
      return s;
    };
    add("klinecharts.min.js", () => {
      // local file missing → try the CDN, then give up gracefully
      const old = document.getElementById("kline-lib"); if (old) old.remove();
      const s = document.createElement("script");
      s.id = "kline-lib"; s.src = "https://cdn.jsdelivr.net/npm/klinecharts@9.8.10/dist/umd/klinecharts.min.js";
      s.onload = cb;
      s.onerror = () => fail("Could not load the charting library (offline?).");
      document.head.appendChild(s);
    });
  }

  const indBtn = (name, label) => `<button class="tb-btn" data-ind="${name}">${label}</button>`;
  const drawBtn = (name, label) => `<button class="tb-btn" data-draw="${name}">${label}</button>`;

  function render() {
    document.getElementById("charts-page").innerHTML = `
      <div class="charts-bar">
        <div class="cb-left">
          <div class="chart-id" id="chart-id"></div>
          <div class="chart-quote" id="chart-quote"></div>
        </div>
        <div class="chart-search">
          <input id="sym-input" list="sym-list" placeholder="Search any NSE symbol — e.g. TATAPOWER" autocomplete="off" />
          <datalist id="sym-list">${POPULAR.map((s) => `<option value="${s}"></option>`).join("")}</datalist>
          <button id="sym-go">Load</button>
        </div>
      </div>

      <div class="chart-toolbar">
        <span class="tb-label">Overlays</span>
        ${indBtn("MA", "MA")}${indBtn("EMA", "EMA")}${indBtn("BOLL", "BOLL")}${indBtn("SAR", "SAR")}
        <span class="tb-sep"></span>
        <span class="tb-label">Studies</span>
        ${indBtn("VOL", "Volume")}${indBtn("MACD", "MACD")}${indBtn("RSI", "RSI")}${indBtn("KDJ", "KDJ")}
        <span class="tb-sep"></span>
        <span class="tb-label">Draw</span>
        ${drawBtn("straightLine", "Trend")}${drawBtn("horizontalStraightLine", "Horiz")}${drawBtn("rayLine", "Ray")}${drawBtn("fibonacciLine", "Fib")}
        <button class="tb-btn danger" id="draw-clear">Clear</button>
        <span class="tb-spacer"></span>
        <div class="chart-chips" id="chart-chips">${CHIPS.map((s) => `<button class="csym" data-sym="${s}">${s}</button>`).join("")}</div>
      </div>

      <div class="tv-wrap"><div id="kline"><div class="tv-loading">Loading charts…</div></div></div>
      <p class="blk-note">Indicators &amp; drawing tools are fully functional. Data is illustrative in this prototype — demo stocks reuse FinSight's seeded series; other symbols are simulated. In production this connects to your broker's live history. Not investment advice.</p>`;

    // search
    const go = () => { const v = document.getElementById("sym-input").value.trim(); if (v) loadSymbol(v); };
    document.getElementById("sym-go").addEventListener("click", go);
    document.getElementById("sym-input").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    // chips
    document.querySelectorAll("#chart-chips .csym").forEach((b) => b.addEventListener("click", () => loadSymbol(b.dataset.sym)));
    // indicators
    document.querySelectorAll("[data-ind]").forEach((b) => b.addEventListener("click", () => {
      const n = b.dataset.ind;
      (n === "MA" || n === "EMA" || n === "BOLL" || n === "SAR") ? toggleMain(n, b) : toggleSub(n, b);
    }));
    // drawing
    document.querySelectorAll("[data-draw]").forEach((b) => b.addEventListener("click", () => chart && chart.createOverlay(b.dataset.draw)));
    document.getElementById("draw-clear").addEventListener("click", () => chart && chart.removeOverlay());

    loadKline(initChart);
  }

  // Resize when returning to the tab / window resize.
  window.addEventListener("resize", () => { if (chart) chart.resize(); });

  // Deep-link from other views (e.g. Portfolio "Advanced chart").
  D.openChart = function (sym) {
    D.switchView("charts");
    loadKline(() => { if (!chart) initChart(); loadSymbol(sym); if (chart) chart.resize(); });
  };

  D.register("charts", render);
})();
