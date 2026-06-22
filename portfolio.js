/* portfolio.js — Portfolio view: summary, holdings, chart, analysis, news. */
(function () {
  "use strict";
  const D = window.D;
  const { inr, inrCompact, pct, cls, signalClass, scoreColor, composite, ROWS, totals, STOCKS, HOLDINGS, AVAILABLE_CASH } = D;

  function renderSummary() {
    document.getElementById("summary").innerHTML = `
      <div class="cell hero"><div class="k">Net worth</div><div class="v">${inrCompact(totals.netWorth)}</div><div class="sub muted">Holdings ${inrCompact(totals.current)} · Cash ${inrCompact(AVAILABLE_CASH)}</div></div>
      <div class="cell"><div class="k">Invested</div><div class="v num">${inrCompact(totals.invested)}</div><div class="sub muted">${ROWS.length} instruments</div></div>
      <div class="cell"><div class="k">Current value</div><div class="v num">${inrCompact(totals.current)}</div><div class="sub ${cls(totals.pnl)}">${pct(totals.pnlPct)} overall</div></div>
      <div class="cell"><div class="k">Total P&amp;L</div><div class="v num ${cls(totals.pnl)}">${(totals.pnl >= 0 ? "+" : "") + inrCompact(totals.pnl)}</div><div class="sub ${cls(totals.pnl)}">${pct(totals.pnlPct)}</div></div>
      <div class="cell"><div class="k">Day's P&amp;L</div><div class="v num ${cls(totals.dayPnl)}">${(totals.dayPnl >= 0 ? "+" : "") + inrCompact(totals.dayPnl)}</div><div class="sub ${cls(totals.dayPnl)}">${pct(totals.dayPct)} today</div></div>`;
    D.countUp(document.querySelector("#summary .cell.hero .v"), totals.netWorth, (v) => inrCompact(v), 1000);
  }

  function renderHoldings() {
    document.getElementById("holdings-count").textContent = `${ROWS.length} positions`;
    const list = document.getElementById("holdings-list");
    list.innerHTML = ROWS.map(
      (r) => `
      <div class="hcard" data-sym="${r.symbol}" tabindex="0" role="button" aria-label="${r.s.name}">
        <div class="hcard-top"><div><span class="hcard-sym">${r.symbol}</span><span class="hcard-cap">${r.s.cap}</span></div><span class="hcard-ltp">${inr(r.ltp)}</span></div>
        <div class="hcard-mid"><span class="hcard-name">${r.qty} qty · avg ${inr(r.avgPrice, 0)}</span><span class="hcard-chg ${cls(r.dayChgPct)}">${pct(r.dayChgPct)}</span></div>
        <div class="hcard-bot"><span class="hcard-pnl ${cls(r.pnl)}">${(r.pnl >= 0 ? "+" : "") + inrCompact(r.pnl)} · ${pct(r.pnlPct)}</span><span class="chip ${signalClass(r.s.signal)}">${r.s.signal}</span></div>
      </div>`
    ).join("");
    list.querySelectorAll(".hcard").forEach((c) => {
      c.addEventListener("click", () => selectStock(c.dataset.sym));
      c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectStock(c.dataset.sym); } });
    });
  }

  function renderCash() {
    document.getElementById("cash-card").innerHTML = `
      <div class="lbl">Available to deploy</div><div class="amt">${inr(AVAILABLE_CASH, 0)}</div>
      <div class="hint">Screener flags <b>2 names</b> in your universe with improving fundamental + technical scores this period.</div>
      <button class="deploy-link" id="go-screener">Open screener →</button>`;
    document.getElementById("go-screener").addEventListener("click", () => D.switchView("screener"));
  }

  // --- Chart ----------------------------------------------------------------
  let chart, candleSeries, volSeries, maSeries;
  function initChart() {
    const c = document.getElementById("chart");
    chart = LightweightCharts.createChart(c, {
      layout: { background: { type: "solid", color: "rgba(0,0,0,0)" }, textColor: "#8492a8", fontFamily: "Fira Code, monospace" },
      grid: { vertLines: { color: "rgba(255,255,255,0.03)" }, horzLines: { color: "rgba(255,255,255,0.03)" } },
      rightPriceScale: { borderColor: "rgba(255,255,255,0.07)" },
      timeScale: { borderColor: "rgba(255,255,255,0.07)", rightOffset: 4 },
      crosshair: { mode: LightweightCharts.CrosshairMode.Normal }, autoSize: true,
    });
    candleSeries = chart.addCandlestickSeries({ upColor: "#34d399", downColor: "#f4625a", borderUpColor: "#34d399", borderDownColor: "#f4625a", wickUpColor: "#34d399", wickDownColor: "#f4625a" });
    volSeries = chart.addHistogramSeries({ priceFormat: { type: "volume" }, priceScaleId: "vol" });
    chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    maSeries = chart.addLineSeries({ color: "rgba(245,166,35,0.9)", lineWidth: 1, priceLineVisible: false, lastValueVisible: false });
    D.chart = chart;
  }
  function sma(candles, period) {
    const out = [];
    for (let i = period - 1; i < candles.length; i++) {
      let sum = 0; for (let j = i - period + 1; j <= i; j++) sum += candles[j].close;
      out.push({ time: candles[i].time, value: +(sum / period).toFixed(2) });
    }
    return out;
  }
  function renderChart(sym) {
    const s = STOCKS[sym];
    candleSeries.setData(s.candles);
    volSeries.setData(s.candles.map((d) => ({ time: d.time, value: d.volume, color: d.close >= d.open ? "rgba(52,211,153,0.4)" : "rgba(244,98,90,0.4)" })));
    maSeries.setData(sma(s.candles, 50));
    chart.timeScale().fitContent();
  }
  function renderChartHead(sym) {
    const r = ROWS.find((x) => x.symbol === sym), s = STOCKS[sym], t = s.technicals;
    document.getElementById("chart-head").innerHTML = `
      <div><div class="ch-sym">${s.symbol}</div><div class="ch-name">${s.name} · ${s.exchange} · ${s.sector}</div></div>
      <div style="margin-left:auto; text-align:right"><div class="ch-price">${inr(r.ltp)}</div><div class="ch-chg ${cls(r.dayChgPct)}">${pct(r.dayChgPct)} today</div></div>
      <button class="adv-chart-btn" id="adv-chart">Advanced chart ↗</button>
      <div class="ch-meta"><span><b>RSI</b> ${t.rsi}</span><span><b>Trend</b> ${t.trend}</span><span><b>Support</b> ${inr(t.support, 0)}</span><span><b>Resistance</b> ${inr(t.resistance, 0)}</span><span><b>50/200 DMA</b> ${t.ma50Above200 ? "Golden (bullish)" : "Death (bearish)"}</span><span><b>Volume</b> ${t.volSignal}</span></div>`;
    const adv = document.getElementById("adv-chart");
    if (adv) adv.addEventListener("click", () => { if (D.openChart) D.openChart(sym); });
    document.getElementById("chart-foot").innerHTML = `
      <span class="lg"><span class="swatch" style="background:#34d399"></span> Up candle</span>
      <span class="lg"><span class="swatch" style="background:#f4625a"></span> Down candle</span>
      <span class="lg"><span class="swatch" style="background:rgba(245,166,35,0.9)"></span> 50-day MA</span>
      <span class="lg" style="margin-left:auto">Daily · 180 sessions · illustrative data</span>`;
  }

  function signalDesc(sig) {
    if (sig === "Strong") return "Fundamental, technical and sentiment data are aligned positively.";
    if (sig === "Caution") return "Multiple momentum / sentiment signals have softened — monitor closely.";
    return "Signals are mixed-to-constructive with no dominant downside flag.";
  }
  const scoreRow = (label, v) => `<div class="score-row"><div class="score-top"><span>${label}</span><b>${v}/100</b></div><div class="bar"><i style="width:${v}%; background:${scoreColor(v)}"></i></div></div>`;

  // Compact version of the Overview SVG gauge (same zoned arc, rounded cap, glow).
  function miniGauge(score) {
    const color = score >= 67 ? "var(--up)" : score >= 45 ? "var(--amber)" : "var(--down)";
    const LV = 235.62, val = (score / 100) * LV;
    return `
      <div class="gauge mini">
        <svg viewBox="0 0 120 120" class="gauge-svg" role="img" aria-label="Composite score ${score} of 100">
          <g transform="rotate(135 60 60)">
            <circle class="gz" cx="60" cy="60" r="50" stroke="var(--down)" stroke-dasharray="${(0.45 * LV).toFixed(1)} 1000" stroke-dashoffset="0"></circle>
            <circle class="gz" cx="60" cy="60" r="50" stroke="var(--amber)" stroke-dasharray="${(0.22 * LV).toFixed(1)} 1000" stroke-dashoffset="-${(0.45 * LV).toFixed(1)}"></circle>
            <circle class="gz" cx="60" cy="60" r="50" stroke="var(--up)" stroke-dasharray="${(0.33 * LV).toFixed(1)} 1000" stroke-dashoffset="-${(0.67 * LV).toFixed(1)}"></circle>
            <circle class="gauge-val" cx="60" cy="60" r="50" style="--len:${val.toFixed(1)}; stroke:${color}; filter:drop-shadow(0 0 5px ${color})"></circle>
          </g>
        </svg>
        <div class="gauge-center"><span class="gauge-num" style="color:${color}">${score}</span></div>
      </div>`;
  }

  function renderAnalysis(sym) {
    const s = STOCKS[sym], f = s.fundamentals, sc = s.scores, comp = composite(sc);
    const fItem = (k, v) => `<div class="f"><div class="fk">${k}</div><div class="fv">${v}</div></div>`;
    document.getElementById("tab-analysis").innerHTML = `
      <div class="signal-banner">${miniGauge(comp)}<div><div class="big">Signal <span class="chip ${signalClass(s.signal)}">${s.signal}</span></div><div class="desc">${signalDesc(s.signal)}</div></div></div>
      <div class="section-label">Composite scores</div><div class="scores">${scoreRow("Fundamental", sc.fundamental)}${scoreRow("Technical", sc.technical)}${scoreRow("News sentiment", sc.sentiment)}</div>
      <div class="section-label">AI analysis summary</div><div class="ai-card"><div class="ai-head"><span class="spark">✦</span> Generated overview · informational</div>${s.aiSummary}</div>
      <div class="section-label">Fundamental snapshot</div>
      <div class="fgrid">${fItem("Market cap", f.marketCap)}${fItem("P / E", f.pe)}${fItem("P / B", f.pb)}${fItem("ROE", f.roe + "%")}${fItem("Debt / Equity", f.debtToEquity == null ? "—" : f.debtToEquity)}${fItem("Div. yield", f.dividendYield + "%")}${fItem("Rev growth YoY", f.revenueGrowthYoY + "%")}${fItem("Profit growth YoY", f.profitGrowthYoY + "%")}</div>`;
  }

  function renderNews(sym) {
    const s = STOCKS[sym];
    const neg = s.news.filter((n) => n.sentiment === "negative").length;
    const pos = s.news.filter((n) => n.sentiment === "positive").length;
    const ago = (m) => (m < 60 ? m + "m ago" : Math.round(m / 60) + "h ago");
    const items = s.news.map((n) => `<div class="nitem ${n.sentiment}"><div class="nt">${n.t}</div><div class="nmeta"><span>${n.src}</span><span><span class="stag">${n.sentiment}</span> · ${ago(n.mins)}</span></div></div>`).join("");
    const r = ROWS.find((x) => x.symbol === sym);
    let verdict;
    if (neg > pos) verdict = `Negative news currently outweighs positive (${neg} vs ${pos}). Combined with a softening technical score, the data suggests <b>elevated near-term volatility</b> for this position.`;
    else if (pos > neg) verdict = `Positive news outweighs negative (${pos} vs ${neg}). News flow is <b>supportive</b> of the current trend in the data shown.`;
    else verdict = `News flow is balanced (${pos} positive / ${neg} negative). No dominant directional signal from headlines.`;
    document.getElementById("tab-news").innerHTML = `
      <div class="section-label">Headlines mapped to ${s.symbol}</div><div class="news-list">${items}</div>
      <div class="impact-box"><b>Position impact (informational).</b> Your exposure here is <b>${inrCompact(r.current)}</b> (${((r.current / totals.current) * 100).toFixed(1)}% of holdings). ${verdict}</div>`;
  }

  function selectStock(sym) {
    document.querySelectorAll(".hcard").forEach((c) => c.classList.toggle("is-active", c.dataset.sym === sym));
    renderChartHead(sym); renderChart(sym); renderAnalysis(sym); renderNews(sym);
  }

  function wireTabs() {
    document.querySelectorAll(".tab").forEach((t) =>
      t.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((x) => x.classList.remove("is-active"));
        t.classList.add("is-active");
        document.getElementById("tab-analysis").classList.toggle("hidden", t.dataset.tab !== "analysis");
        document.getElementById("tab-news").classList.toggle("hidden", t.dataset.tab !== "news");
      })
    );
  }

  // Jump from the News feed (or anywhere) straight to a stock's News & impact tab.
  D.gotoStock = function (sym) {
    D.switchView("portfolio");
    selectStock(sym);
    document.querySelectorAll(".tab").forEach((x) => x.classList.remove("is-active"));
    const nt = document.querySelector('.tab[data-tab="news"]');
    if (nt) nt.classList.add("is-active");
    document.getElementById("tab-analysis").classList.add("hidden");
    document.getElementById("tab-news").classList.remove("hidden");
  };

  D.register("portfolio", function () {
    renderSummary(); renderHoldings(); renderCash(); initChart(); wireTabs();
    selectStock(HOLDINGS[0].symbol);
  });
})();
