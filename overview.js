/* overview.js — Final2-style command center: hero + market card grid. */
(function () {
  "use strict";
  const D = window.D;
  const { inr, inrCompact, pct, cls, signalClass, composite, ROWS, totals, DATA, AVAILABLE_CASH, STOCKS } = D;
  const TODAY = new Date(2026, 5, 21);
  const daysUntil = (d) => Math.round((new Date(d) - TODAY) / 86400000);
  const PAL = ["#7c6cf0", "#3fcf8e", "#f5b544", "#5b9df9", "#f0656a", "#22d3ee", "#a78bfa"];

  function healthModel() {
    const tot = totals.current, w = (r) => r.current / tot;
    const momentum = Math.round(ROWS.reduce((a, r) => a + w(r) * r.s.scores.technical, 0));
    const valuation = Math.round(ROWS.reduce((a, r) => a + w(r) * r.s.scores.fundamental, 0));
    const topPos = Math.max(...ROWS.map((r) => w(r) * 100));
    const map = {};
    ROWS.forEach((r) => { const k = r.s.sector.split(" / ")[0].split(" (")[0]; map[k] = (map[k] || 0) + w(r) * 100; });
    const topSector = Math.max(...Object.values(map));
    const diversification = Math.round(Math.max(0, Math.min(100, ROWS.length * 15 - Math.max(0, topSector - 35) * 1.5 - Math.max(0, topPos - 25))));
    const risk = Math.round(Math.max(0, Math.min(100, 100 - topPos - Math.max(0, topSector - 30) * 1.2)));
    return { health: Math.round((diversification + risk + valuation + momentum) / 4), topPos, topSector };
  }

  function sectors() {
    const tot = totals.current, map = {};
    ROWS.forEach((r) => { const k = r.s.sector.split(" / ")[0].split(" (")[0]; map[k] = (map[k] || 0) + r.current; });
    return Object.entries(map).map(([label, v]) => ({ label, v, p: (v / tot) * 100 })).sort((a, b) => b.v - a.v);
  }

  function donut(slices) {
    let acc = 0; const stops = [];
    slices.forEach((s, i) => { const c = PAL[i % PAL.length], deg = (s.p / 100) * 360; stops.push(`${c} ${acc}deg ${acc + deg}deg`); acc += deg; });
    return `<div class="donut2" style="background:conic-gradient(${stops.join(",")})"><div class="donut2-hole"></div></div>`;
  }

  function render() {
    const h = healthModel();
    const deployedPct = (totals.current / totals.netWorth) * 100;
    const riskScore = Math.min(95, Math.round(38 + h.topPos + h.topSector * 0.2));
    const secs = sectors();
    const varAmt = Math.round(totals.current * 0.0275);
    const topH = ROWS.slice().sort((a, b) => composite(b.s.scores) - composite(a.s.scores)).slice(0, 4);
    const news = ROWS.flatMap((r) => STOCKS[r.symbol].news.map((n) => ({ ...n, sym: r.symbol }))).sort((a, b) => a.mins - b.mins).slice(0, 4);
    const events = DATA.EVENTS.filter((e) => daysUntil(e.date) >= 0).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 4);
    const ago = (m) => (m < 60 ? m + "m" : Math.round(m / 60) + "h");
    const senti = (s) => (s === "positive" ? "Bullish" : s === "negative" ? "Bearish" : "Neutral");

    const seg = secs.map((s, i) => `<i style="width:${s.p}%;background:${PAL[i % PAL.length]}"></i>`).join("");
    const legend = secs.map((s, i) => `<li><span class="dot2" style="background:${PAL[i % PAL.length]}"></span><span class="lg-l">${s.label}</span><span class="lg-v num">${s.p.toFixed(0)}%</span></li>`).join("");

    document.getElementById("overview-page").innerHTML = `
      <section class="hero2">
        <div class="h2-col">
          <div class="h2-label">Portfolio Value</div>
          <div class="h2-big" id="h2-nw">${inrCompact(totals.netWorth)}</div>
        </div>
        <div class="h2-col h2-grow">
          <div class="h2-line"><span class="h2-label">Capital Deployed</span><span class="h2-idle">${inrCompact(AVAILABLE_CASH)} idle</span></div>
          <div class="deploy-bar"><i style="width:${deployedPct}%"></i></div>
          <div class="h2-sub">${inrCompact(totals.current)} deployed · ${deployedPct.toFixed(1)}% of net worth</div>
        </div>
        <div class="h2-col h2-right">
          <div class="h2-label">Daily P&amp;L</div>
          <div class="h2-big ${cls(totals.dayPnl)}">${(totals.dayPnl >= 0 ? "+" : "") + inrCompact(totals.dayPnl)} <span class="h2-pct">(${pct(totals.dayPct)})</span></div>
        </div>
      </section>

      <div class="grid2">
        <section class="card2 span-perf">
          <div class="c2-head"><h3>Portfolio Performance</h3>
            <div class="pf-ranges" id="pf-ranges">${["1W", "1M", "3M", "6M", "ALL"].map((r, i) => `<button class="pf-range ${r === "6M" ? "is-active" : ""}" data-n="${[5, 21, 63, 126, 9999][i]}">${r}</button>`).join("")}</div>
          </div>
          <div id="pf-chart" class="pf-chart"></div>
        </section>

        <section class="card2 span-risk">
          <div class="c2-head"><h3>AI Risk Sentinel</h3></div>
          <div class="risk-row"><span class="c2-label">Risk Score</span><b class="risk-v">${riskScore}<small>/100</small></b></div>
          <div class="risk-bar"><i style="width:${riskScore}%"></i></div>
          <div class="risk-split">
            <div class="rk-panel">
              <div class="rk-h"><span class="c2-label">Sector Exposure</span><span class="num rk-var">${inrCompact(varAmt)} VaR</span></div>
              <div class="seg-bar">${seg}</div>
              <ul class="rk-legend">${legend}</ul>
            </div>
            <div class="rk-panel rk-donut">
              <div class="rk-h"><span class="c2-label">Allocation</span></div>
              <div class="donut-wrap">${donut(secs)}<span class="donut-mid">${secs[0].p.toFixed(0)}%</span></div>
            </div>
          </div>
        </section>

        <section class="card2 span-top">
          <div class="c2-head"><h3>Top Holdings</h3></div>
          <div class="strat-list">
            ${topH.map((r) => `<div class="strat"><div class="strat-l"><div class="strat-name">${r.symbol}</div><div class="strat-sub">Score ${composite(r.s.scores)} · ${r.s.cap}</div></div><div class="strat-r"><div class="strat-val ${cls(r.pnlPct)}">${pct(r.pnlPct)}</div><span class="chip ${signalClass(r.s.signal)}">${r.s.signal}</span></div></div>`).join("")}
          </div>
          <a class="view-more" data-view="screener" tabindex="0" role="button">View screener →</a>
        </section>

        <section class="card2 span-live">
          <div class="c2-head"><h3>Holdings Snapshot</h3></div>
          <table class="snap">
            <thead><tr><th>Symbol</th><th>Qty</th><th>Price</th><th>Change</th><th>Signal</th><th>Status</th></tr></thead>
            <tbody>${ROWS.map((r, i) => `<tr data-sym="${r.symbol}" tabindex="0" role="button"><td class="snap-sym"><span class="coin" style="background:${PAL[i % PAL.length]}">${r.symbol[0]}</span>${r.symbol}</td><td class="num">${r.qty}</td><td class="num">${inr(r.ltp)}</td><td class="num ${cls(r.dayChgPct)}">${pct(r.dayChgPct)}</td><td><span class="chip ${signalClass(r.s.signal)}">${r.s.signal}</span></td><td><span class="snap-st">Holding</span></td></tr>`).join("")}</tbody>
          </table>
        </section>

        <section class="card2 span-mi">
          <div class="c2-head"><h3>AI Market Insights</h3></div>
          <div class="mi-list">
            ${news.map((n) => `<div class="mi-item" data-sym="${n.sym}" tabindex="0" role="button"><div class="mi-t">${n.t}</div><div class="mi-meta"><span class="mi-badge ${n.sentiment}">${senti(n.sentiment)}</span><span class="mi-ago">${n.sym} · ${ago(n.mins)} ago</span></div></div>`).join("")}
          </div>
        </section>

        <section class="card2 span-cal">
          <div class="c2-head"><h3>Economic Calendar</h3></div>
          <div class="ec-list">
            ${events.map((e) => { const imp = e.type === "Results" ? "High" : e.type === "Dividend" ? "Medium" : "Low"; const d = new Date(e.date); return `<div class="ec-item"><div class="ec-date">${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</div><div class="ec-main"><div class="ec-top"><span class="ec-sym">${e.symbol}</span><span class="ec-imp ${imp.toLowerCase()}">${imp}</span></div><div class="ec-detail">${e.detail}</div></div></div>`; }).join("")}
          </div>
        </section>
      </div>`;

    D.countUp(document.getElementById("h2-nw"), totals.netWorth, (v) => inrCompact(v), 1000);
    initPfChart();
    document.querySelectorAll("#pf-ranges .pf-range").forEach((b) =>
      b.addEventListener("click", () => {
        document.querySelectorAll("#pf-ranges .pf-range").forEach((x) => x.classList.remove("is-active"));
        b.classList.add("is-active");
        setRange(parseInt(b.dataset.n, 10));
      })
    );
    document.querySelectorAll('#overview-page [data-view]').forEach((el) => el.addEventListener("click", () => D.switchView(el.dataset.view)));
    document.querySelectorAll("#overview-page .snap tbody tr, #overview-page .mi-item").forEach((el) => {
      const go = () => D.gotoStock(el.dataset.sym);
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }

  // --- Portfolio-value area chart (hero of the performance card) ------------
  let pfChart, pfSeries, pfData;
  function buildSeries() {
    const ref = ROWS[0].s.candles, days = ref.length, out = [];
    for (let i = 0; i < days; i++) {
      let v = AVAILABLE_CASH;
      ROWS.forEach((r) => { v += r.qty * r.s.candles[i].close; });
      out.push({ time: ref[i].time, value: Math.round(v) });
    }
    return out;
  }
  function pfColors() {
    const light = document.documentElement.getAttribute("data-theme") === "light";
    return light
      ? { text: "#6d756f", grid: "rgba(0,0,0,0.05)", line: "#20808d", top: "rgba(32,128,141,0.20)", bottom: "rgba(32,128,141,0.0)" }
      : { text: "#8893ab", grid: "rgba(255,255,255,0.045)", line: "#7c6cf0", top: "rgba(124,108,240,0.26)", bottom: "rgba(124,108,240,0.0)" };
  }
  function initPfChart() {
    const el = document.getElementById("pf-chart");
    if (!el || !window.LightweightCharts) return;
    const c = pfColors();
    pfChart = LightweightCharts.createChart(el, {
      layout: { background: { type: "solid", color: "rgba(0,0,0,0)" }, textColor: c.text, fontFamily: "Inter, sans-serif" },
      grid: { vertLines: { visible: false }, horzLines: { color: c.grid } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true },
      crosshair: { mode: LightweightCharts.CrosshairMode.Magnet, vertLine: { labelVisible: false }, horzLine: { labelVisible: false } },
      handleScroll: false, handleScale: false, autoSize: true,
    });
    pfSeries = pfChart.addAreaSeries({ lineColor: c.line, topColor: c.top, bottomColor: c.bottom, lineWidth: 2, priceLineVisible: false, lastValueVisible: false });
    pfData = buildSeries();
    setRange(126);
    D.onThemeChange = rethemePf;
  }
  function setRange(n) {
    if (!pfSeries) return;
    pfSeries.setData(n >= pfData.length ? pfData : pfData.slice(pfData.length - n));
    pfChart.timeScale().fitContent();
  }
  function rethemePf() {
    if (!pfChart) return;
    const c = pfColors();
    pfChart.applyOptions({ layout: { textColor: c.text }, grid: { horzLines: { color: c.grid } } });
    pfSeries.applyOptions({ lineColor: c.line, topColor: c.top, bottomColor: c.bottom });
  }

  D.register("overview", render);
})();
